from bson import ObjectId
from helpers.db import db

recipeDB = db['recipes']
userDB = db['users']

def getRecipeById(userId, recipeId):
    try:
        recipeOid = ObjectId(recipeId)
        userOid = ObjectId(userId)
    except Exception:
        return 103, None
    try:
        recipe = recipeDB.find_one({'_id': recipeOid})
    except Exception as e:
        print(e)
        return 105, None
    if recipe is None:
        return 102, None
    if recipe.get('owner_id') != userOid and not recipe.get('is_public'):
        return 101, None

    author = userDB.find_one({'_id': recipe['owner_id']}, {'name': 1})

    recipe['_id'] = str(recipe['_id'])
    recipe['owner_id'] = str(recipe['owner_id'])
    recipe['favouriteCount'] = recipe.get('favouriteCount', 0)
    recipe['author'] = {
        'id': str(author['_id']) if author else None,
        'name': author['name'] if author else ''
    }
    if 'created_at' in recipe:
        recipe['created_at'] = recipe['created_at'].isoformat()
    if 'updated_at' in recipe:
        recipe['updated_at'] = recipe['updated_at'].isoformat()
    return 0, recipe
