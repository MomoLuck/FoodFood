from bson import ObjectId
from helpers.db import db

recipeDB = db['recipes']

def getRecipeById(userId, recipeId):
    try:
        recipeOid = ObjectId(recipeId)
    except Exception:
        return 103, None
    try:
        recipe = recipeDB.find_one({'_id': recipeOid})
    except Exception as e:
        print(e)
        return 101, None
    if recipe is None:
        return 103, None
    if not recipe['is_public'] and userId != str(recipe['owner_id']):
        return 102, None
    recipe['_id'] = str(recipe['_id'])
    recipe['owner_id'] = str(recipe['owner_id'])
    recipe['favouriteCount'] = recipe.get('favouriteCount', 0)
    if 'created_at' in recipe:
        recipe['created_at'] = recipe['created_at'].isoformat()
    if 'updated_at' in recipe:
        recipe['updated_at'] = recipe['updated_at'].isoformat()
    return 0, recipe
