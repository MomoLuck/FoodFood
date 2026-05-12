import os
import uuid
from PIL import Image, ImageOps
from flask import Flask, request, jsonify
from helpers import signin, add_recipe, get_owner_recipes, sessions, get_id_recipe, delete_recipe, edit_recipe, \
    favourites, get_feed, get_author_of_week, get_user
from helpers import register as register_helper

app = Flask(__name__)


# --- CORS (provisorisch, fuer dev offen)
@app.after_request
def addCorsHeaders(response):
    origin = request.headers.get('Origin', '*')
    response.headers['Access-Control-Allow-Origin'] = origin
    response.headers['Access-Control-Allow-Methods'] = 'GET, POST, OPTIONS'
    response.headers['Access-Control-Allow-Headers'] = 'Content-Type, Authorization'
    response.headers['Vary'] = 'Origin'
    return response


# --- Authorization
def bearerUser():
    authHeader = request.headers.get('Authorization', '')
    if not authHeader.startswith('Bearer '):
        return None
    return sessions.getUser(authHeader[7:])


@app.route('/auth/login', methods=['POST'])
def login():
    data = request.get_json(silent=True) or {}
    if 'username' not in data or 'password' not in data:
        return jsonify({'message': 'username and password required'}), 400
    task, authUser = signin.signin(data['username'], data['password'])
    if task == 0:
        token = sessions.createSession(authUser['_id'])
        return jsonify({'message': 'Login successful', 'token': token, 'user': authUser}), 200
    return jsonify({'message': 'Wrong username or password'}), 401

@app.route('/auth/logout', methods=['POST'])
def logout():
    authHeader = request.headers.get('Authorization', '')
    if authHeader.startswith('Bearer '):
        sessions.deleteSession(authHeader[7:])
    return jsonify({'message': 'Logged out'}), 200

@app.route('/auth/register', methods=['POST'])
def register():
    data = request.get_json(silent=True) or {}
    name = data.get('name')
    username = data.get('username')
    password = data.get('password')
    language = data.get('language', 'de')

    if not name or not username or not password:
        return jsonify({'message': 'name, username and password required'}), 400

    task, newUser = register_helper.registerUser(name, username, password, language)
    if task == 0:
        token = sessions.createSession(newUser['_id'])
        return jsonify({'message': 'Registration successful', 'token': token, 'user': newUser}), 200
    elif task == 103:
        return jsonify({'message': 'Password must be at least 8 characters with a digit and a special character'}), 400
    elif task == 104:
        return jsonify({'message': 'Username already taken'}), 409
    else:
        return jsonify({'message': 'Registration failed'}), 500


# --- Recipe-CRUD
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
    else:
        return jsonify({'message': 'Recipe could not be updated'}), 500


# --- Feed (Rudi)
@app.route('/feed/getfeed', methods=['POST'])
def getFeed():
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
    authorId = data.get('authorId') if isinstance(data.get('authorId'), str) else None

    task, feed = get_feed.getFeed(offset, tags, level, q, cookTimeMax, authorId)

    if task == 0:
        return jsonify({'message': 'Feed retrieved', 'feed': feed}), 200
    return jsonify({'message': 'Failed to load feed', 'feed': []}), 500

@app.route('/feed/getaow', methods=['POST'])
def getAOW():
    user = bearerUser()
    if user is None:
        return jsonify({'message': 'Unauthorized'}), 401

    task, aow = get_author_of_week.get_author_of_week()

    if task == 0:
        return jsonify({'message': 'AOW retrieved', 'aow': aow}), 200
    elif task == 102:
        return jsonify({'message': 'No AOW available', 'aow': {}}), 200
    else:
        return jsonify({'message': 'Failed to load AOW', 'aow': {}}), 500


# --- Image Upload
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


# --- Users (public profile lookup)
@app.route('/users/getuser', methods=['POST'])
def getUserById():
    if bearerUser() is None:
        return jsonify({'message': 'Unauthorized'}), 401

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


# --- Favourites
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


# --- Calendar

# --- Shopping

# --- AI


if __name__ == '__main__':
    app.run(host='0.0.0.0', debug=True)
