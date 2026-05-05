from pymongo import MongoClient
from bson import ObjectId
from helpers.db import MONGO_URI
from datetime import datetime, timezone

client = MongoClient(MONGO_URI)
db = client['FoodFood']
recipeDB = db['recipes']

FIELDS = {'title', 'description', 'is_public', 'servings',
          'ingredients', 'steps', 'tags', 'nutrients', 'image_url'}

def editRecipe(ownerId, recipeId, changes):
    update = {k: v for k, v in changes.items() if k in FIELDS}
    if not update:
        return 103

    update['updated_at'] = datetime.now(timezone.utc)

    try:
        result = recipeDB.update_one(
            {'_id': ObjectId(recipeId), 'owner_id': ObjectId(ownerId)},
            {'$set': update}
        )
    except Exception as e:
        print(e)
        return 104

    if result.matched_count == 0:
        if recipeDB.find_one({'_id': ObjectId(recipeId)}):
            return 101
        return 102

    return 0
