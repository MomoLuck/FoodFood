from bson import ObjectId
from helpers.db import db
from helpers.recipe_checks import deleteImage

recipeDB = db['recipes']
favouritesDB = db['favourites']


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

    favouritesDB.delete_many({'recipeId': recipeOid})

    result = recipeDB.delete_one({'_id': recipeOid, 'owner_id': userOid})
    if result.deleted_count == 1:
        deleteImage(recipe.get('image_url'))
        return 0
    return 105
