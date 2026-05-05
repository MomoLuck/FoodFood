from pymongo import MongoClient
from bson import ObjectId
from helpers.db import MONGO_URI

client = MongoClient(MONGO_URI)
db = client['FoodFood']
recipeDB = db['recipes']

def deleteRecipe(userId, recipeId):
    recipe = recipeDB.find_one({'_id': ObjectId(recipeId)})

    if recipe:
        if userId == str(recipe['owner_id']):
            recipeDB.delete_one({'_id': ObjectId(recipeId)})
            return 0
        else:
            return 101
    else:
        return 102
