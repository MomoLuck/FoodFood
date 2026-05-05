from pymongo import MongoClient
from bson import ObjectId
from helpers.db import MONGO_URI
from datetime import datetime, timezone

client = MongoClient(MONGO_URI)
db = client['FoodFood']
recipeDB = db['recipes']

def edit_recipe(ownerId, recipeId, title, description, is_public, servings, ingredients, steps, tags, nutrients):
    recipeToEdit = recipeDB.find_one({'_id': ObjectId(recipeId)})
    if recipeToEdit:
        if str(recipeToEdit['owner_id']) == ownerId:
            recipeDB.update_one({'_id': ObjectId(recipeId)}, {'$set': {
                'title': title,
                'description': description,
                'is_public': is_public,
                'servings': servings,
                'ingredients': ingredients,
                'steps': steps,
                'tags': tags,
                'nutrients': nutrients,
                'updated_at': datetime.now(timezone.utc)
            }})
            return 0
        else:
            return 101
    else:
        return 102
