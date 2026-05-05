# --- Kleine Info
# Diese langen Kommentare sind nur temporär für die änderungen an jedem geret da kannst du dann prompt weglöschen
# Was sich geändert hat :
#     - Created_at und Updated_at sind wieder da (schemas wurden geupdated; bitte in Backend/schemas schauen)
#     - Gibt jetzt ein neues Schema (für Sessions)
#     - imageURL is auch wieder da (mach ich eh keine sorge)
#     - username für login statt userID
#     - addRecipe gibt die ID vom neuen Rezept zurück
#     - Gibt jetzt ein script für testuser (Backend/seed.py)
#     - Hab Bilder upload gemacht (unterer Part muss du nicht wirklich anschauen wenn du willst)


from flask import Flask, request, jsonify
from helpers import signin, add_recipe, get_owner_recipes, sessions, get_id_recipe, delete_recipe, edit_recipe

app = Flask(__name__)

# --- Session-Token-Auth (neu, ersetzt PW-bei-jedem-Request)
# Vorher: signin() rannte als Guard vor jedem Endpoint, bcrypt-Check für jeden Call
# Jetzt: /login einmalig → Bearer-Token, andere Routen lesen Authorization-Header
# bearer_user() returnt das User-Dict oder None, wenn Token fehlt/abgelaufen
# /logout entfernt den Token serverseitig, /addrecipe und /getrecipes brauchen kein PW mehr

# --- Achtung Sessiontokens
def bearer_user():
    auth_header = request.headers.get('Authorization', '')
    if not auth_header.startswith('Bearer '):
        return None
    return sessions.get_user(auth_header[7:])

@app.route('/login', methods=['POST'])
def login():
    data = request.get_json()
    auth = signin.signin(data['username'], data['password'])
    if auth['status'] == 0:
        token = sessions.create_session(auth['user']['_id'])
        return jsonify({'message': 'Login successful', 'token': token, 'user': auth['user']}), 200
    elif auth['status'] == 101:
        return jsonify({'message': 'Wrong Password!'}), 400
    else:
        return jsonify({'message': 'User not found'}), 400

@app.route('/logout', methods=['POST'])
def logout():
    auth_header = request.headers.get('Authorization', '')
    if auth_header.startswith('Bearer '):
        sessions.delete_session(auth_header[7:])
    return jsonify({'message': 'Logged out'}), 200

# --- Ab jetzt keine Sessiontokens mehr (nicht wirklich nur einmal die ersten 5 Zeilen)
@app.route('/addrecipe', methods=['POST'])
def addrecipe():
    user = bearer_user()
    if user is None:
        return jsonify({'message': 'Unauthorized'}), 401

    data = request.get_json()
    result = add_recipe.addRecipe(user['_id'], data['title'], data['description'], data['is_public'],
                                  data['servings'], data['ingredients'], data['steps'], data['tags'],
                                  data.get('image_url'), data.get('nutrients'))
    if result['status'] == 0:
        return jsonify({'message': 'Recipe successfully added!', 'id': result['id']}), 200
    else:
        return jsonify({'message': f"Failure in AddRecipe: {result['status']}"}), 400

@app.route('/getrecipes/', methods=['POST'])
def getrecipes():
    user = bearer_user()
    if user is None:
        return jsonify({'message': 'Unauthorized'}), 401

    data = request.get_json(silent=True) or {}
    if data.get('recipeId') is None:
        result = get_owner_recipes.getOwnerRecipes(user['_id'])
        if result['status'] == 0:
            return jsonify({'message': 'Recipes successfully retrieved!', 'payload': result['payload']}), 200
        elif result['status'] == 102:
            return jsonify({'message': 'No Recipes where found!'}), 400
        else:
            return jsonify({'message': 'Failure in get owner recipes!'}), 400
    else:
        result = get_id_recipe.getRecipeById(user['_id'],data.get('recipeId'))
        if result['status'] == 0:
            return jsonify({'payload': result['payload']}), 200
        elif result['status'] == 102:
            return jsonify({'message': 'Requested Recipe is not publicly available!'}), 400
        elif result['status'] == 103:
            return jsonify({'message': 'No Recipes where found!'}), 400
        else:
            return jsonify({'message': 'Failure in get id recipes!'}), 400

@app.route('/deleterecipe', methods=['POST'])
def deleterecipe():
    user = bearer_user()
    if user is None:
        return jsonify({'message': 'Unauthorized'}), 401

    data = request.get_json()
    if data.get('recipeId') is not None:
        task = delete_recipe.deleteRecipe(user['_id'], data['recipeId'])
        if task == 0:
            return jsonify({'message': 'Recipe successfully deleted!'}), 200
        elif task == 101:
            return jsonify({'message': 'Not your recipe!☝'}), 400
        elif task == 102:
            return jsonify({'message': 'Recipes not found!☝'}), 400
    else:
        return jsonify({'message': 'Not all data provided!☝'}), 400

@app.route('/editrecipe', methods=['POST'])
def editrecipe():
    user = bearer_user()
    if user is None:
        return jsonify({'message': 'Unauthorized'}), 401

    data = request.get_json(silent=True) or {}
    recipe_id = data.get('recipeId')
    if not recipe_id:
        return jsonify({'message': 'recipeId required'}), 400

    changes = {k: v for k, v in data.items() if k != 'recipeId'}
    result = edit_recipe.editRecipe(user['_id'], recipe_id, changes)

    if result['status'] == 0:
        return jsonify({'message': 'Recipe successfully updated!'}), 200
    elif result['status'] == 101:
        return jsonify({'message': 'Not your Recipe!'}), 400
    elif result['status'] == 102:
        return jsonify({'message': 'Recipe not Found!'}), 400
    elif result['status'] == 103:
        return jsonify({'message': 'Nothing to update'}), 400
    else:
        return jsonify({'message': 'Edit failed'}), 400


    

# ----------
# --- Image Upload (separat vom Rest)
# Endpoint /upload-image nimmt multipart/form-data Feld "file"
# Pillow normalisiert auf WebP, max 1200px Kante, EXIF wird stripped (Datenschutz)
# Speichert nach /FoodFood/Frontend/uploads/<uuid>.webp, returnt {image_url}
# Ordner wird automatisch erstellt falls nicht vorhanden (wichtig für frische Clones)

import os
import uuid
from PIL import Image, ImageOps

UPLOAD_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'Frontend', 'uploads'))
ALLOWED_MIME = {'image/jpeg', 'image/png', 'image/webp'}
MAX_BYTES = 5 * 1024 * 1024
MAX_EDGE = 1200

@app.route('/upload-image', methods=['POST'])
def upload_image():
    user = bearer_user()
    if user is None:
        return jsonify({'message': 'Unauthorized'}), 401

    if 'file' not in request.files:
        return jsonify({'message': 'No file field'}), 400

    file = request.files['file']
    if file.mimetype not in ALLOWED_MIME:
        return jsonify({'message': f'Unsupported MIME: {file.mimetype}'}), 400

    file.stream.seek(0, os.SEEK_END)
    size = file.stream.tell()
    file.stream.seek(0)
    if size > MAX_BYTES:
        return jsonify({'message': f'File too large ({size} bytes, max {MAX_BYTES})'}), 400

    try:
        img = Image.open(file.stream)
        img = ImageOps.exif_transpose(img)
        img.thumbnail((MAX_EDGE, MAX_EDGE))
        if img.mode in ('P', 'RGBA'):
            img = img.convert('RGB')
    except Exception as e:
        return jsonify({'message': f'Invalid image: {e}'}), 400

    os.makedirs(UPLOAD_DIR, exist_ok=True)
    filename = f'{uuid.uuid4().hex}.webp'
    img.save(os.path.join(UPLOAD_DIR, filename), 'WEBP', quality=82, method=6)

    return jsonify({'image_url': f'/uploads/{filename}'}), 200


if __name__ == '__main__':
    app.run(debug=True)

