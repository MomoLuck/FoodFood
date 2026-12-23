import os
import uuid
from PIL import Image, ImageOps
from flask import Flask, request, jsonify, make_response
from flask_limiter import Limiter
from flask_limiter.util import get_remote_address
from werkzeug.middleware.proxy_fix import ProxyFix
from helpers import signin, add_recipe, get_owner_recipes, sessions, get_id_recipe, delete_recipe, edit_recipe, \
    favourites, get_feed, get_author_of_week, get_user, update_user, change_password, calendar as cal_helper, shopping, ai_import, delete_user, key_crypto
from helpers import register as register_helper

app = Flask(__name__)

# --- echte client-IP aus X-Forwarded-For
app.wsgi_app = ProxyFix(app.wsgi_app, x_for=1, x_proto=1, x_host=1)

# --- rate-limiting; storage -> mongo, wegen gunicorn-worker
#     swallow_errors -> bei storage-problemen kein ausfall
limiter = Limiter(
    key_func=get_remote_address,
    app=app,
    storage_uri=os.getenv('FF_MONGO_URI', 'memory://'),
    default_limits=[],
    swallow_errors=True
)


# --- health-check (kein auth) -> frontend pingt ob api geht
@app.route('/health', methods=['GET'])
def health():
    return jsonify({'status': 'ok'}), 200


# --- auth
# --- session-cookie: httpOnly, Secure (nur https), SameSite=Strict (CSRF-schutz)
COOKIE_NAME = 'ff_token'
COOKIE_MAX_AGE = 7 * 24 * 3600  # --- == sessions.SESSION_TTL (7 tage)

# --- remember=False -> cookie nur bis der browser zugeht
def _authResponse(payload, status, token, remember=True):
    resp = make_response(jsonify(payload), status)
    resp.set_cookie(COOKIE_NAME, token, max_age=COOKIE_MAX_AGE if remember else None,
                    httponly=True, secure=True, samesite='Strict', path='/')
    return resp

# --- token aus cookie (primaer) oder Authorization-header (fallback fuer alte clients)
def _tokenFromRequest():
    token = request.cookies.get(COOKIE_NAME)
    if token:
        return token
    authHeader = request.headers.get('Authorization', '')
    if authHeader.startswith('Bearer '):
        return authHeader[7:]
    return None

def bearerUser():
    return sessions.getUser(_tokenFromRequest())


@app.route('/auth/login', methods=['POST'])
@limiter.limit("10 per minute")
def login():
    data = request.get_json(silent=True) or {}
    username = data.get('username')
    password = data.get('password')
    # --- str-typ check -> NoSQL-injection-prevention
    if not isinstance(username, str) or not isinstance(password, str):
        return jsonify({'message': 'username and password required'}), 400
    task, authUser = signin.signin(username, password)
    if task == 0:
        token = sessions.createSession(authUser['_id'])
        return _authResponse({'message': 'Login successful', 'user': authUser}, 200, token, data.get('remember') is not False)
    return jsonify({'message': 'Wrong username or password'}), 401

@app.route('/auth/logout', methods=['POST'])
def logout():
    token = _tokenFromRequest()
    if token:
        sessions.deleteSession(token)
    resp = make_response(jsonify({'message': 'Logged out'}), 200)
    resp.delete_cookie(COOKIE_NAME, path='/')
    return resp

@app.route('/auth/register', methods=['POST'])
@limiter.limit("5 per minute")
def register():
    data = request.get_json(silent=True) or {}
    name = data.get('name')
    username = data.get('username')
    password = data.get('password')
    language = data.get('language', 'de')

    # --- str-typ check -> mongo-operator-injection
    if not isinstance(name, str) or not isinstance(username, str) or not isinstance(password, str):
        return jsonify({'message': 'name, username and password required'}), 400
    if not name or not username or not password:
        return jsonify({'message': 'name, username and password required'}), 400
    if not isinstance(language, str):
        language = 'de'

    task, newUser = register_helper.registerUser(name, username, password, language)
    if task == 0:
        token = sessions.createSession(newUser['_id'])
        return _authResponse({'message': 'Registration successful', 'user': newUser}, 200, token)
    elif task == 103:
        return jsonify({'message': 'Password must be at least 8 characters with a digit and a special character'}), 400
    elif task == 104:
        return jsonify({'message': 'Username already taken'}), 409
    else:
        return jsonify({'message': 'Registration failed'}), 500

@app.route('/auth/changepassword', methods=['POST'])
@limiter.limit("10 per minute")
def changePassword():
    user = bearerUser()
    if user is None:
        return jsonify({'message': 'Unauthorized'}), 401

    data = request.get_json(silent=True) or {}
    oldPw = data.get('oldPassword')
    newPw = data.get('newPassword')
    if not oldPw or not newPw:
        return jsonify({'message': 'oldPassword and newPassword required'}), 400

    task = change_password.changePassword(user['_id'], oldPw, newPw)
    if task == 0:
        return jsonify({'message': 'Password changed'}), 200
    elif task == 101:
        return jsonify({'message': 'Wrong current password'}), 403
    elif task == 102:
        return jsonify({'message': 'User not found'}), 404
    elif task == 103:
        return jsonify({'message': 'New password must be at least 8 chars with a digit and a special character'}), 400
    else:
        return jsonify({'message': 'Failed to change password'}), 500


# --- recipe-crud
IMPORTED_PHOTO = 'Das Foto stammt von einer fremden Seite und geht nur in privaten Rezepten. Lade ein eigenes Foto hoch, um das Rezept zu veröffentlichen.'

@app.route('/recipes/addrecipe', methods=['POST'])
def addRecipe():
    user = bearerUser()
    if user is None:
        return jsonify({'message': 'Unauthorized'}), 401

    data = request.get_json(silent=True) or {}
    required = ['title', 'description', 'is_public', 'servings', 'cookTime', 'ingredients', 'steps', 'tags']
    missing = [k for k in required if k not in data]
    if missing:
        return jsonify({'message': f'Missing fields: {missing}'}), 400

    task, recipeId = add_recipe.addRecipe(user['_id'], data['title'], data['description'], data['is_public'],
                                          data['servings'], data['cookTime'], data['ingredients'], data['steps'], data['tags'],
                                          data.get('image_url'), data.get('nutrients'), data.get('level'))
    if task == 0:
        return jsonify({'message': 'Recipe added', 'id': recipeId}), 200
    elif task == 103:
        return jsonify({'message': 'Invalid recipe data'}), 400
    elif task == 107:
        return jsonify({'message': IMPORTED_PHOTO}), 409
    else:
        return jsonify({'message': 'Recipe could not be added'}), 500

@app.route('/recipes/getrecipes', methods=['POST'])
def getRecipes():
    user = bearerUser()
    if user is None:
        return jsonify({'message': 'Unauthorized'}), 401

    data = request.get_json(silent=True) or {}
    try:
        offset = max(0, int(data.get('offset') or 0))
    except (TypeError, ValueError):
        offset = 0
    try:
        tags = data.get('tags')
        if not isinstance(tags, list) or not tags or not all(isinstance(t, str) for t in tags):
            tags = None
    except (TypeError, ValueError):
        tags = None
    try:
        level = data.get('level')
        if level not in ('easy', 'medium', 'hard'):
            level = None
    except (TypeError, ValueError):
        level = None
    try:
        cookTimeMax = data.get('cookTimeMax')
        cookTimeMax = max(1, int(cookTimeMax)) if cookTimeMax else None
    except (TypeError, ValueError):
        cookTimeMax = None
    try:
        q = data.get('q')
        q = q.strip()[:100] if isinstance(q, str) and q.strip() else None
    except (TypeError, ValueError):
        q = None

    if not data.get('recipeId'):
        task, payload = get_owner_recipes.getOwnerRecipes(user['_id'], offset, tags, level, q, cookTimeMax)
        if task == 0:
            return jsonify({'message': 'Recipes retrieved', 'payload': payload}), 200
        elif task == 102:
            return jsonify({'message': 'No recipes yet', 'payload': []}), 200
        elif task == 103:
            return jsonify({'message': 'Invalid user id'}), 400
        else:
            return jsonify({'message': 'Failed to load recipes'}), 500
    else:
        task, payload = get_id_recipe.getRecipeById(user['_id'], data.get('recipeId'))
        if task == 0:
            return jsonify({'message': 'Recipe retrieved', 'payload': payload}), 200
        elif task == 101:
            return jsonify({'message': 'Not your recipe'}), 403
        elif task == 102:
            return jsonify({'message': 'Recipe not found'}), 404
        elif task == 103:
            return jsonify({'message': 'Invalid recipe id'}), 400
        else:
            return jsonify({'message': 'Failed to load recipe'}), 500

@app.route('/recipes/getpublic', methods=['POST'])
def getPublicRecipe():
    from helpers.db import db
    from bson import ObjectId
    data = request.get_json(silent=True) or {}
    rid = data.get('recipeId')
    if not rid:
        return jsonify({'message': 'recipeId required'}), 400
    try:
        roid = ObjectId(rid)
    except Exception:
        return jsonify({'message': 'Invalid recipe id'}), 400
    recipe = db['recipes'].find_one({'_id': roid, 'is_public': True})
    if not recipe:
        return jsonify({'message': 'Recipe not found or not public'}), 404
    author = db['users'].find_one({'_id': recipe['owner_id']}, {'name': 1})
    recipe['_id'] = str(recipe['_id'])
    recipe['owner_id'] = str(recipe['owner_id'])
    recipe['favouriteCount'] = recipe.get('favouriteCount', 0)
    recipe['author'] = {
        'id':   str(author['_id']) if author else None,
        'name': author['name'] if author else ''
    }
    if 'created_at' in recipe and hasattr(recipe['created_at'], 'isoformat'):
        recipe['created_at'] = recipe['created_at'].isoformat()
    if 'updated_at' in recipe and hasattr(recipe['updated_at'], 'isoformat'):
        recipe['updated_at'] = recipe['updated_at'].isoformat()
    return jsonify({'message': 'Recipe retrieved', 'payload': recipe}), 200


@app.route('/recipes/deleterecipe', methods=['POST'])
def deleteRecipe():
    user = bearerUser()
    if user is None:
        return jsonify({'message': 'Unauthorized'}), 401

    data = request.get_json(silent=True) or {}
    if not data.get('recipeId'):
        return jsonify({'message': 'recipeId required'}), 400

    task = delete_recipe.deleteRecipe(user['_id'], data['recipeId'])
    if task == 0:
        return jsonify({'message': 'Recipe deleted'}), 200
    elif task == 101:
        return jsonify({'message': 'Not your recipe'}), 403
    elif task == 102:
        return jsonify({'message': 'Recipe not found'}), 404
    elif task == 103:
        return jsonify({'message': 'Invalid recipe id'}), 400
    else:
        return jsonify({'message': 'Recipe could not be deleted'}), 500

@app.route('/recipes/editrecipe', methods=['POST'])
def editRecipe():
    user = bearerUser()
    if user is None:
        return jsonify({'message': 'Unauthorized'}), 401

    data = request.get_json(silent=True) or {}
    recipeId = data.get('recipeId')
    if not recipeId:
        return jsonify({'message': 'recipeId required'}), 400

    changes = {k: v for k, v in data.items() if k != 'recipeId'}
    task = edit_recipe.editRecipe(user['_id'], recipeId, changes)

    if task == 0:
        return jsonify({'message': 'Recipe updated'}), 200
    elif task == 101:
        return jsonify({'message': 'Not your recipe'}), 403
    elif task == 102:
        return jsonify({'message': 'Recipe not found'}), 404
    elif task == 103:
        return jsonify({'message': 'Nothing to update or invalid data'}), 400
    elif task == 107:
        return jsonify({'message': IMPORTED_PHOTO}), 409
    else:
        return jsonify({'message': 'Recipe could not be updated'}), 500


# --- feed -> public, kein auth-check
@app.route('/feed/getfeed', methods=['POST'])
def getFeed():
    data = request.get_json(silent=True) or {}
    try:
        offset = max(0, int(data.get('offset') or 0))
    except (TypeError, ValueError):
        offset = 0
    try:
        tags = data.get('tags')
        if not isinstance(tags, list) or not tags or not all(isinstance(t, str) for t in tags):
            tags = None
    except (TypeError, ValueError):
        tags = None
    try:
        level = data.get('level')
        if level not in ('easy', 'medium', 'hard'):
            level = None
    except (TypeError, ValueError):
        level = None
    try:
        cookTimeMax = data.get('cookTimeMax')
        cookTimeMax = max(1, int(cookTimeMax)) if cookTimeMax else None
    except (TypeError, ValueError):
        cookTimeMax = None
    try:
        q = data.get('q')
        q = q.strip()[:100] if isinstance(q, str) and q.strip() else None
    except (TypeError, ValueError):
        q = None
    authorId = data.get('authorId') if isinstance(data.get('authorId'), str) else None

    task, feed = get_feed.getFeed(offset, tags, level, q, cookTimeMax, authorId)

    if task == 0:
        return jsonify({'message': 'Feed retrieved', 'feed': feed}), 200
    return jsonify({'message': 'Failed to load feed', 'feed': []}), 500

@app.route('/feed/getaow', methods=['POST'])
def getAOW():
    task, aow = get_author_of_week.get_author_of_week()

    if task == 0:
        return jsonify({'message': 'AOW retrieved', 'aow': aow}), 200
    elif task == 102:
        return jsonify({'message': 'No AOW available', 'aow': {}}), 200
    else:
        return jsonify({'message': 'Failed to load AOW', 'aow': {}}), 500


# --- image upload
UPLOAD_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'Frontend', 'uploads'))
ALLOWED_FORMATS = {'JPEG', 'PNG', 'WEBP'}
MAX_BYTES = 5 * 1024 * 1024
MAX_EDGE = 1200

@app.route('/uploadimage', methods=['POST'])
def uploadImage():
    user = bearerUser()
    if user is None:
        return jsonify({'message': 'Unauthorized'}), 401

    if request.content_length is not None and request.content_length > MAX_BYTES:
        return jsonify({'message': f'File too large (max {MAX_BYTES} bytes)'}), 413

    if 'file' not in request.files:
        return jsonify({'message': 'No file provided'}), 400

    file = request.files['file']
    file.stream.seek(0, os.SEEK_END)
    size = file.stream.tell()
    file.stream.seek(0)
    if size > MAX_BYTES:
        return jsonify({'message': f'File too large: {size} bytes (max {MAX_BYTES})'}), 413

    try:
        img = Image.open(file.stream)
        if img.format not in ALLOWED_FORMATS:
            return jsonify({'message': f'Unsupported file type: {img.format}'}), 400
        img = ImageOps.exif_transpose(img)
        img.thumbnail((MAX_EDGE, MAX_EDGE))
        if img.mode in ('P', 'RGBA'):
            img = img.convert('RGB')
    except Exception as e:
        return jsonify({'message': f'Invalid image: {e}'}), 400

    os.makedirs(UPLOAD_DIR, exist_ok=True)
    filename = f'{uuid.uuid4().hex}.webp'
    img.save(os.path.join(UPLOAD_DIR, filename), 'WEBP', quality=82, method=6)

    return jsonify({'message': 'Image uploaded', 'image_url': f'/uploads/{filename}'}), 200


# --- users -> public profile-lookup + profile-update
@app.route('/users/getuser', methods=['POST'])
def getUserById():
    data = request.get_json(silent=True) or {}
    userId = data.get('userId')
    if not userId:
        return jsonify({'message': 'userId required'}), 400

    task, payload = get_user.getUser(userId)
    if task == 0:
        return jsonify({'message': 'User retrieved', 'user': payload}), 200
    elif task == 102:
        return jsonify({'message': 'User not found'}), 404
    elif task == 103:
        return jsonify({'message': 'Invalid user id'}), 400
    else:
        return jsonify({'message': 'Failed to load user'}), 500

@app.route('/users/getme', methods=['POST'])
def getMe():
    user = bearerUser()
    if user is None:
        return jsonify({'message': 'Unauthorized'}), 401
    # --- ganzer user
    from helpers.db import db
    from bson import ObjectId
    u = db['users'].find_one({'_id': ObjectId(user['_id'])}, {'password_hash': 0})
    if not u:
        return jsonify({'message': 'User not found'}), 404
    u['_id'] = str(u['_id'])
    for k in ('created_at','updated_at'):
        if k in u and hasattr(u[k], 'isoformat'):
            u[k] = u[k].isoformat()
    # --- aiApiKey nie an den client geben
    u['aiKeySet'] = bool(u.get('aiApiKey'))
    u.pop('aiApiKey', None)
    return jsonify({'message': 'Me retrieved', 'user': u}), 200

@app.route('/users/updateprofile', methods=['POST'])
def updateProfile():
    user = bearerUser()
    if user is None:
        return jsonify({'message': 'Unauthorized'}), 401

    data = request.get_json(silent=True) or {}
    task = update_user.updateUserProfile(user['_id'], data)
    if task == 0:
        return jsonify({'message': 'Profile updated'}), 200
    elif task == 102:
        return jsonify({'message': 'User not found'}), 404
    elif task == 103:
        return jsonify({'message': 'Nothing valid to update'}), 400
    else:
        return jsonify({'message': 'Failed to update profile'}), 500

@app.route('/users/deleteme', methods=['POST'])
def deleteMe():
    user = bearerUser()
    if user is None:
        return jsonify({'message': 'Unauthorized'}), 401
    task = delete_user.deleteUser(user['_id'])
    if task == 0:
        return jsonify({'message': 'Account deleted'}), 200
    elif task == 102:
        return jsonify({'message': 'User not found'}), 404
    elif task == 103:
        return jsonify({'message': 'Invalid user id'}), 400
    else:
        return jsonify({'message': 'Failed to delete account'}), 500

@app.route('/users/updateusername', methods=['POST'])
def updateUsername():
    user = bearerUser()
    if user is None:
        return jsonify({'message': 'Unauthorized'}), 401

    data = request.get_json(silent=True) or {}
    newUsername = data.get('username')
    if not newUsername:
        return jsonify({'message': 'username required'}), 400

    task = update_user.updateUsername(user['_id'], newUsername)
    if task == 0:
        return jsonify({'message': 'Username updated'}), 200
    elif task == 102:
        return jsonify({'message': 'User not found'}), 404
    elif task == 103:
        return jsonify({'message': 'Invalid username (3-20 chars)'}), 400
    elif task == 104:
        return jsonify({'message': 'Username already taken'}), 409
    else:
        return jsonify({'message': 'Failed to update username'}), 500


# --- favourites
@app.route('/favourites/addfavourite', methods=['POST'])
def addFavourite():
    user = bearerUser()
    if user is None:
        return jsonify({'message': 'Unauthorized'}), 401

    data = request.get_json(silent=True) or {}
    recipeId = data.get('recipeId')
    if not recipeId:
        return jsonify({'message': 'recipeId required'}), 400

    task, count = favourites.addFavourite(user['_id'], recipeId)
    if task == 0:
        return jsonify({'message': 'Favourite added', 'favouriteCount': count}), 200
    elif task == 102:
        return jsonify({'message': 'Recipe not found'}), 404
    elif task == 103:
        return jsonify({'message': 'Invalid id'}), 400
    elif task == 104:
        return jsonify({'message': 'Already favourited'}), 409
    else:
        return jsonify({'message': 'Failed to add favourite'}), 500

@app.route('/favourites/removefavourite', methods=['POST'])
def removeFavourite():
    user = bearerUser()
    if user is None:
        return jsonify({'message': 'Unauthorized'}), 401

    data = request.get_json(silent=True) or {}
    recipeId = data.get('recipeId')
    if not recipeId:
        return jsonify({'message': 'recipeId required'}), 400

    task, count = favourites.removeFavourite(user['_id'], recipeId)
    if task == 0:
        return jsonify({'message': 'Favourite removed', 'favouriteCount': count}), 200
    elif task == 102:
        return jsonify({'message': 'Not favourited'}), 404
    elif task == 103:
        return jsonify({'message': 'Invalid id'}), 400
    else:
        return jsonify({'message': 'Failed to remove favourite'}), 500

@app.route('/favourites/getfavourites', methods=['POST'])
def getFavourites():
    user = bearerUser()
    if user is None:
        return jsonify({'message': 'Unauthorized'}), 401

    task, payload = favourites.getUserFavourites(user['_id'])
    if task == 0:
        return jsonify({'message': 'Favourites retrieved', 'payload': payload}), 200
    elif task == 102:
        return jsonify({'message': 'No favourites yet', 'payload': []}), 200
    elif task == 103:
        return jsonify({'message': 'Invalid user id'}), 400
    else:
        return jsonify({'message': 'Failed to load favourites'}), 500


# --- calendar
@app.route('/calendar/getweek', methods=['POST'])
def calendarGetWeek():
    user = bearerUser()
    if user is None:
        return jsonify({'message': 'Unauthorized'}), 401

    data = request.get_json(silent=True) or {}
    start = data.get('start')
    if not isinstance(start, str):
        return jsonify({'message': 'start (ISO date) required'}), 400

    task, week = cal_helper.getWeek(user['_id'], start)
    if task == 0:
        return jsonify({'message': 'Week retrieved', 'week': week}), 200
    elif task == 103:
        return jsonify({'message': 'Invalid date'}), 400
    else:
        return jsonify({'message': 'Failed to load week'}), 500

@app.route('/calendar/addmeal', methods=['POST'])
def calendarAddMeal():
    user = bearerUser()
    if user is None:
        return jsonify({'message': 'Unauthorized'}), 401

    data = request.get_json(silent=True) or {}
    task = cal_helper.addMeal(user['_id'], data.get('date'), data.get('recipeId'), data.get('mealType', 'other'))
    if task == 0:
        return jsonify({'message': 'Meal added'}), 200
    elif task == 102:
        return jsonify({'message': 'Recipe not found'}), 404
    elif task == 103:
        return jsonify({'message': 'Invalid input'}), 400
    elif task == 104:
        return jsonify({'message': 'Already planned for this slot'}), 409
    else:
        return jsonify({'message': 'Failed to add meal'}), 500

@app.route('/calendar/removemeal', methods=['POST'])
def calendarRemoveMeal():
    user = bearerUser()
    if user is None:
        return jsonify({'message': 'Unauthorized'}), 401

    data = request.get_json(silent=True) or {}
    task = cal_helper.removeMeal(user['_id'], data.get('date'), data.get('recipeId'), data.get('mealType', 'other'))
    if task == 0:
        return jsonify({'message': 'Meal removed'}), 200
    elif task == 102:
        return jsonify({'message': 'Day not found'}), 404
    elif task == 103:
        return jsonify({'message': 'Invalid input'}), 400
    else:
        return jsonify({'message': 'Failed to remove meal'}), 500

@app.route('/calendar/movemeal', methods=['POST'])
def calendarMoveMeal():
    user = bearerUser()
    if user is None:
        return jsonify({'message': 'Unauthorized'}), 401

    data = request.get_json(silent=True) or {}
    task = cal_helper.moveMeal(user['_id'], data.get('fromDate'), data.get('toDate'),
                                data.get('recipeId'), data.get('mealType', 'other'))
    if task == 0:
        return jsonify({'message': 'Meal moved'}), 200
    elif task == 102:
        return jsonify({'message': 'Source not found'}), 404
    elif task == 103:
        return jsonify({'message': 'Invalid input'}), 400
    else:
        return jsonify({'message': 'Failed to move meal'}), 500

@app.route('/calendar/setday', methods=['POST'])
def calendarSetDay():
    user = bearerUser()
    if user is None:
        return jsonify({'message': 'Unauthorized'}), 401

    data = request.get_json(silent=True) or {}
    task = cal_helper.setDay(user['_id'], data.get('date'), data.get('items'))
    if task == 0:
        return jsonify({'message': 'Day saved'}), 200
    elif task == 103:
        return jsonify({'message': 'Invalid input'}), 400
    else:
        return jsonify({'message': 'Failed to save day'}), 500


# --- shopping
@app.route('/shopping/getlists', methods=['POST'])
def shoppingGetLists():
    user = bearerUser()
    if user is None:
        return jsonify({'message': 'Unauthorized'}), 401
    task, lists = shopping.getListsForUser(user['_id'])
    if task == 0:
        return jsonify({'message': 'Lists retrieved', 'lists': lists}), 200
    return jsonify({'message': 'Failed', 'lists': []}), 500

@app.route('/shopping/generaterecipe', methods=['POST'])
def shoppingGenerateRecipe():
    user = bearerUser()
    if user is None:
        return jsonify({'message': 'Unauthorized'}), 401
    data = request.get_json(silent=True) or {}
    if not data.get('recipeId') or not data.get('servings'):
        return jsonify({'message': 'recipeId and servings required'}), 400
    task, lid = shopping.generateForRecipe(user['_id'], data['recipeId'], data['servings'])
    if task == 0:
        return jsonify({'message': 'List generated', 'listId': lid}), 200
    elif task == 102:
        return jsonify({'message': 'Recipe not found'}), 404
    elif task == 103:
        return jsonify({'message': 'Invalid input'}), 400
    else:
        return jsonify({'message': 'Failed to generate'}), 500

@app.route('/shopping/generateweek', methods=['POST'])
def shoppingGenerateWeek():
    user = bearerUser()
    if user is None:
        return jsonify({'message': 'Unauthorized'}), 401
    data = request.get_json(silent=True) or {}
    start = data.get('start')
    if not isinstance(start, str):
        return jsonify({'message': 'start (ISO date) required'}), 400
    task, created = shopping.generateForWeek(user['_id'], start, data.get('days', 7))
    if task == 0:
        return jsonify({'message': 'Generated from week', 'created': created}), 200
    elif task == 103:
        return jsonify({'message': 'Invalid input'}), 400
    else:
        return jsonify({'message': 'Failed to generate'}), 500

@app.route('/shopping/toggleitem', methods=['POST'])
def shoppingToggleItem():
    user = bearerUser()
    if user is None:
        return jsonify({'message': 'Unauthorized'}), 401
    data = request.get_json(silent=True) or {}
    task = shopping.toggleItem(user['_id'], data.get('listId'), data.get('itemIndex'))
    if task == 0:
        return jsonify({'message': 'Toggled'}), 200
    elif task == 102:
        return jsonify({'message': 'List not found'}), 404
    elif task == 103:
        return jsonify({'message': 'Invalid input'}), 400
    else:
        return jsonify({'message': 'Failed'}), 500

@app.route('/shopping/deletelist', methods=['POST'])
def shoppingDeleteList():
    user = bearerUser()
    if user is None:
        return jsonify({'message': 'Unauthorized'}), 401
    data = request.get_json(silent=True) or {}
    task = shopping.deleteList(user['_id'], data.get('listId'))
    if task == 0:
        return jsonify({'message': 'List deleted'}), 200
    elif task == 102:
        return jsonify({'message': 'List not found'}), 404
    elif task == 103:
        return jsonify({'message': 'Invalid id'}), 400
    else:
        return jsonify({'message': 'Failed'}), 500

@app.route('/shopping/clearchecked', methods=['POST'])
def shoppingClearChecked():
    user = bearerUser()
    if user is None:
        return jsonify({'message': 'Unauthorized'}), 401
    task, count = shopping.clearChecked(user['_id'])
    if task == 0:
        return jsonify({'message': 'Cleared', 'affected': count}), 200
    return jsonify({'message': 'Failed'}), 500

@app.route('/shopping/clearall', methods=['POST'])
def shoppingClearAll():
    user = bearerUser()
    if user is None:
        return jsonify({'message': 'Unauthorized'}), 401
    task, count = shopping.clearAll(user['_id'])
    if task == 0:
        return jsonify({'message': 'Cleared all', 'affected': count}), 200
    return jsonify({'message': 'Failed'}), 500

# --- extras (freie eintraege)
@app.route('/shopping/extras/get', methods=['POST'])
def shoppingExtrasGet():
    user = bearerUser()
    if user is None:
        return jsonify({'message': 'Unauthorized'}), 401
    task, items = shopping.getExtras(user['_id'])
    if task == 0:
        return jsonify({'message': 'Extras retrieved', 'extras': items}), 200
    return jsonify({'message': 'Failed', 'extras': []}), 500

@app.route('/shopping/extras/add', methods=['POST'])
def shoppingExtrasAdd():
    user = bearerUser()
    if user is None:
        return jsonify({'message': 'Unauthorized'}), 401
    data = request.get_json(silent=True) or {}
    task, eid = shopping.addExtra(user['_id'], data.get('name', ''), data.get('amount'), data.get('unit', ''))
    if task == 0:
        return jsonify({'message': 'Added', 'id': eid}), 200
    elif task == 103:
        return jsonify({'message': 'Invalid input'}), 400
    else:
        return jsonify({'message': 'Failed'}), 500

@app.route('/shopping/extras/toggle', methods=['POST'])
def shoppingExtrasToggle():
    user = bearerUser()
    if user is None:
        return jsonify({'message': 'Unauthorized'}), 401
    data = request.get_json(silent=True) or {}
    task = shopping.toggleExtra(user['_id'], data.get('extraId'))
    if task == 0:
        return jsonify({'message': 'Toggled'}), 200
    elif task == 102:
        return jsonify({'message': 'Not found'}), 404
    elif task == 103:
        return jsonify({'message': 'Invalid id'}), 400
    else:
        return jsonify({'message': 'Failed'}), 500

@app.route('/shopping/extras/remove', methods=['POST'])
def shoppingExtrasRemove():
    user = bearerUser()
    if user is None:
        return jsonify({'message': 'Unauthorized'}), 401
    data = request.get_json(silent=True) or {}
    task = shopping.removeExtra(user['_id'], data.get('extraId'))
    if task == 0:
        return jsonify({'message': 'Removed'}), 200
    elif task == 102:
        return jsonify({'message': 'Not found'}), 404
    elif task == 103:
        return jsonify({'message': 'Invalid id'}), 400
    else:
        return jsonify({'message': 'Failed'}), 500


# --- ai-import
@app.route('/ai/importurl', methods=['POST'])
@limiter.limit("20 per hour")
def aiImportUrl():
    user = bearerUser()
    if user is None:
        return jsonify({'message': 'Unauthorized'}), 401

    data = request.get_json(silent=True) or {}
    provider = data.get('provider')
    apiKey   = data.get('apiKey')
    model    = data.get('model')
    url      = data.get('url')

    if not provider or not apiKey or not model:
        from helpers.db import db
        from bson import ObjectId
        u = db['users'].find_one({'_id': ObjectId(user['_id'])}, {'aiProvider': 1, 'aiApiKey': 1, 'aiModel': 1})
        provider = provider or (u or {}).get('aiProvider')
        apiKey   = apiKey   or key_crypto.decryptKey((u or {}).get('aiApiKey'))
        model    = model    or (u or {}).get('aiModel')

    if not provider or provider not in ('openai','gemini','claude','grok'):
        return jsonify({'message': 'Provider not configured (openai/gemini/claude/grok)'}), 400
    if not apiKey:
        return jsonify({'message': 'API key not configured'}), 400
    if not url:
        return jsonify({'message': 'url required'}), 400

    task, result = ai_import.importFromUrl(provider, apiKey, url, model)
    if task == 0:
        return jsonify({'message': 'Imported', 'recipe': result}), 200
    elif task == 102:
        return jsonify({'message': 'URL fetch failed', 'detail': result}), 502
    elif task == 103:
        return jsonify({'message': 'Invalid input'}), 400
    elif task == 106:
        return jsonify({'message': 'Kein Rezept erkannt', 'detail': result}), 422
    else:
        return jsonify({'message': 'AI import failed', 'detail': result}), 500


@app.route('/ai/importimage', methods=['POST'])
@limiter.limit("20 per hour")
def aiImportImage():
    user = bearerUser()
    if user is None:
        return jsonify({'message': 'Unauthorized'}), 401

    if 'file' not in request.files:
        return jsonify({'message': 'No file provided'}), 400

    provider = request.form.get('provider')
    apiKey   = request.form.get('apiKey')
    model    = request.form.get('model')

    if not provider or not apiKey or not model:
        from helpers.db import db
        from bson import ObjectId
        u = db['users'].find_one({'_id': ObjectId(user['_id'])}, {'aiProvider': 1, 'aiApiKey': 1, 'aiModel': 1})
        provider = provider or (u or {}).get('aiProvider')
        apiKey   = apiKey   or key_crypto.decryptKey((u or {}).get('aiApiKey'))
        model    = model    or (u or {}).get('aiModel')

    if not provider or provider not in ('openai','gemini','claude','grok'):
        return jsonify({'message': 'Provider not configured (openai/gemini/claude/grok)'}), 400
    if not apiKey:
        return jsonify({'message': 'API key not configured'}), 400

    file = request.files['file']
    if request.content_length is not None and request.content_length > MAX_BYTES:
        return jsonify({'message': f'File too large (max {MAX_BYTES} bytes)'}), 413
    fileBytes = file.read()
    mimeType  = file.mimetype or 'image/jpeg'

    task, result = ai_import.importFromImage(provider, apiKey, fileBytes, mimeType, model)
    if task == 0:
        return jsonify({'message': 'Imported', 'recipe': result}), 200
    elif task == 103:
        return jsonify({'message': 'Invalid input'}), 400
    elif task == 106:
        return jsonify({'message': 'Kein Rezept erkannt', 'detail': result}), 422
    else:
        return jsonify({'message': 'AI import failed', 'detail': result}), 500


if __name__ == '__main__':
    debug = os.getenv('FF_DEBUG', '0') == '1'
    app.run(host='0.0.0.0', debug=debug)
