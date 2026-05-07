from flask import Flask, request, jsonify
from helpers import signin, add_recipe, get_owner_recipes, sessions, get_id_recipe, delete_recipe, edit_recipe, \
    favorites, get_feed, get_author_of_week
from helpers import register as register_helper

app = Flask(__name__)


@app.after_request
def addCorsHeaders(response):
    response.headers['Access-Control-Allow-Origin'] = '*'
    response.headers['Access-Control-Allow-Methods'] = 'GET, POST, OPTIONS'
    response.headers['Access-Control-Allow-Headers'] = 'Content-Type, Authorization'
    return response


# --- Authorization
def bearerUser():
    authHeader = request.headers.get('Authorization', '')
    if not authHeader.startswith('Bearer '):
        return None
    return sessions.getUser(authHeader[7:])

@app.route('/login', methods=['POST'])
def login():
    data = request.get_json(silent=True) or {}
    if 'username' not in data or 'password' not in data:
        return jsonify({'message': 'username and password required'}), 400
    task, authUser = signin.signin(data['username'], data['password'])
    if task == 0:
        token = sessions.createSession(authUser['_id'])
        return jsonify({'message': 'Login successful', 'token': token, 'user': authUser}), 200
    else:
        return jsonify({'message': 'Wrong username or password'}), 400

@app.route('/logout', methods=['POST'])
def logout():
    authHeader = request.headers.get('Authorization', '')
    if authHeader.startswith('Bearer '):
        sessions.deleteSession(authHeader[7:])
    return jsonify({'message': 'Logged out'}), 200

@app.route('/register', methods=['POST'])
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
    elif task == 101:
        return jsonify({'message': 'Username already taken'}), 400
    elif task == 102:
        return jsonify({'message': 'Password must be at least 8 characters with a digit and a special character'}), 400
    else:
        return jsonify({'message': 'Registration failed'}), 400


# --- Recipe-CRUD
@app.route('/addrecipe', methods=['POST'])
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
    else:
        return jsonify({'message': 'Recipe could not be added'}), 400

@app.route('/getrecipes', methods=['POST'])
def getRecipes():
    user = bearerUser()
    if user is None:
        return jsonify({'message': 'Unauthorized'}), 401

    data = request.get_json(silent=True) or {}
    if data.get('recipeId') is None:
        task, payload = get_owner_recipes.getOwnerRecipes(user['_id'])
        if task == 0:
            return jsonify({'message': 'Recipes retrieved', 'payload': payload}), 200
        elif task == 102:
            return jsonify({'message': 'No recipes yet', 'payload': []}), 200
        else:
            return jsonify({'message': 'Failed to load recipes'}), 400
    else:
        task, payload = get_id_recipe.getRecipeById(user['_id'], data.get('recipeId'))
        if task == 0:
            return jsonify({'message': 'Recipe retrieved', 'payload': payload}), 200
        elif task == 102:
            return jsonify({'message': 'Recipe is private'}), 400
        elif task == 103:
            return jsonify({'message': 'Recipe not found'}), 400
        else:
            return jsonify({'message': 'Failed to load recipe'}), 400

@app.route('/deleterecipe', methods=['POST'])
def deleteRecipe():
    user = bearerUser()
    if user is None:
        return jsonify({'message': 'Unauthorized'}), 401

    data = request.get_json(silent=True) or {}
    if data.get('recipeId') is None:
        return jsonify({'message': 'recipeId required'}), 400

    task = delete_recipe.deleteRecipe(user['_id'], data['recipeId'])
    if task == 0:
        return jsonify({'message': 'Recipe deleted'}), 200
    elif task == 101:
        return jsonify({'message': 'Not your recipe'}), 400
    elif task == 102:
        return jsonify({'message': 'Recipe not found'}), 400
    else:
        return jsonify({'message': 'Recipe could not be deleted'}), 400

@app.route('/editrecipe', methods=['POST'])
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
        return jsonify({'message': 'Not your recipe'}), 400
    elif task == 102:
        return jsonify({'message': 'Recipe not found'}), 400
    elif task == 103:
        return jsonify({'message': 'Nothing to update'}), 400
    else:
        return jsonify({'message': 'Recipe could not be updated'}), 400


# --- Image Upload
import os
import uuid
from PIL import Image, ImageOps

UPLOAD_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'Frontend', 'uploads'))
ALLOWED_FORMATS = {'JPEG', 'PNG', 'WEBP'}
MAX_BYTES = 5 * 1024 * 1024
MAX_EDGE = 1200

@app.route('/upload-image', methods=['POST'])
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


# --- Favourites
@app.route('/addfavorite', methods=['POST'])
def addFavorite():
    user = bearerUser()
    if user is None:
        return jsonify({'message': 'Unauthorized'}), 401

    data = request.get_json(silent=True) or {}
    recipeId = data.get('recipeId')
    if not recipeId:
        return jsonify({'message': 'recipeId required'}), 400

    task, count = favorites.addFavorite(user['_id'], recipeId)
    if task == 0:
        return jsonify({'message': 'Favorite added', 'favouriteCount': count}), 200
    elif task == 101:
        return jsonify({'message': 'Already favorited'}), 400
    elif task == 102:
        return jsonify({'message': 'Recipe not found'}), 404
    else:
        return jsonify({'message': 'Failed to add favorite'}), 400

@app.route('/removefavorite', methods=['POST'])
def removeFavorite():
    user = bearerUser()
    if user is None:
        return jsonify({'message': 'Unauthorized'}), 401

    data = request.get_json(silent=True) or {}
    recipeId = data.get('recipeId')
    if not recipeId:
        return jsonify({'message': 'recipeId required'}), 400

    task, count = favorites.removeFavorite(user['_id'], recipeId)
    if task == 0:
        return jsonify({'message': 'Favorite removed', 'favouriteCount': count}), 200
    elif task == 101:
        return jsonify({'message': 'Not favorited'}), 400
    else:
        return jsonify({'message': 'Failed to remove favorite'}), 400

@app.route('/getfavorites', methods=['POST'])
def getFavorites():
    user = bearerUser()
    if user is None:
        return jsonify({'message': 'Unauthorized'}), 401

    task, payload = favorites.getUserFavorites(user['_id'])
    if task == 0:
        return jsonify({'message': 'Favorites retrieved', 'payload': payload}), 200
    elif task == 102:
        return jsonify({'message': 'No favorites yet', 'payload': []}), 200
    else:
        return jsonify({'message': 'Failed to load favorites'}), 400


# --- Calender

# --- Shopping

# --- Feed (Rudi)
@app.route('/feed/getfeed', methods=['POST'])
def getFeed():
    user = bearerUser()
    if user is None:
        return jsonify({'message': 'Unauthorized'}), 401

    data = request.get_json(silent=True) or {}
    try:
        offset = int(data.get('offset') or 0)
    except (TypeError, ValueError):
        offset = 0

    task, feed = get_feed.getFeed(offset)

    if task == 0:
        return jsonify({'message': 'Feed retrieved', 'feed': feed}), 200
    elif task == 101:
        return jsonify({'message': 'No public recipes available.', 'feed': []}), 400
    else:
        return jsonify({'message': 'Failed to load feed', 'feed': []}), 400

@app.route('/feed/getaow', methods=['POST'])
def getAOW():
    user = bearerUser()
    if user is None:
        return jsonify({'message': 'Unauthorized'}), 401

    task, aow = get_author_of_week.get_author_of_week()

    if task == 0:
        return jsonify({'message': 'AOW retrieved', 'aow': aow}), 200
    elif task == 101:
        return jsonify({'message': 'No AOW available', 'aow': {}}), 400
    else:
        return jsonify({'message': 'Failed to load AOW', 'aow': {}}), 400


# --- AI



if __name__ == '__main__':
    app.run(host='0.0.0.0', debug=True)
