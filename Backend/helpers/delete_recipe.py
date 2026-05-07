from bson import ObjectId
import os
from helpers.db import db

recipeDB = db['recipes']
favouritesDB = db['favourites']

UPLOAD_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', 'Frontend', 'uploads'))


def deleteRecipe(userId, recipeId):
    try:
        recipeOid = ObjectId(recipeId)
        userOid = ObjectId(userId)
    except Exception:
        return 103

    recipe = recipeDB.find_one({'_id': recipeOid})
    if recipe is None:
        return 102
    if recipe.get('owner_id') != userOid:
        return 101

    # --- bild-file weg (nur eigene uploads, defaults nicht)
    imageUrl = recipe.get('image_url') or ''
    if imageUrl.startswith('/uploads/') and not imageUrl.startswith('/uploads/default/'):
        path = os.path.abspath(os.path.join(UPLOAD_DIR, imageUrl[len('/uploads/'):]))
        if path.startswith(UPLOAD_DIR) and os.path.isfile(path):
            try:
                os.remove(path)
            except OSError as e:
                print(e)

    # --- favourites cascade
    favouritesDB.delete_many({'recipeId': recipeOid})

    result = recipeDB.delete_one({'_id': recipeOid, 'owner_id': userOid})
    if result.deleted_count == 1:
        return 0
    return 105
