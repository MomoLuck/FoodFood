from pymongo import MongoClient
from bson import ObjectId
from helpers.db import MONGO_URI

client = MongoClient(MONGO_URI)
db = client['FoodFood']
recipeDB = db['recipes']

def getRecipeById(user_id, recipe_id):
    try:
        recipe = dict(recipeDB.find_one({'_id': ObjectId(recipe_id)})) # Error is error das is ok
    except Exception as e:
        print(e)
        return {'status': 101}

    if recipe and (recipe['is_public'] or user_id == str(recipe['owner_id'])):
        recipe['_id'] = str(recipe['_id'])
        recipe['owner_id'] = str(recipe['owner_id'])
        if 'created_at' in recipe:
            recipe['created_at'] = recipe['created_at'].isoformat()
        if 'updated_at' in recipe:
            recipe['updated_at'] = recipe['updated_at'].isoformat()
        return {'status': 0, 'payload': recipe}
    elif recipe and recipe['is_public'] is False:
        return {'status': 102}
    else:
        return {'status': 103}
