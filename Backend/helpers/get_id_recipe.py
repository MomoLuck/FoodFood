from pymongo import MongoClient
from bson import ObjectId
from helpers.db import MONGO_URI

client = MongoClient(MONGO_URI)
db = client['FoodFood']
recipeDB = db['recipes']

def getRecipeById(recipe_id):
    try:
        recipe = dict(recipeDB.find_one({'_id': ObjectId(recipe_id)}))
    except Exception as e:
        print(e)
        return {'status': 101}

    if recipe and recipe['is_public']:
        return {'status': 0, 'payload': recipe}
    elif recipe and recipe['is_public'] is False:
        return {'status': 102}
    else:
        return {'status': 103}