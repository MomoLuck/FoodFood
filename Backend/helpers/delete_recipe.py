from bson import ObjectId
from helpers.db import db

recipeDB = db['recipes']

def deleteRecipe(userId, recipeId):
    try:
        recipeOid = ObjectId(recipeId)
        userOid = ObjectId(userId)
    except Exception:
        return 102

    result = recipeDB.delete_one({'_id': recipeOid, 'owner_id': userOid})
    if result.deleted_count == 1:
        return 0

    if recipeDB.find_one({'_id': recipeOid}):
        return 101
    return 102
