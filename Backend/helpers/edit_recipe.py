from pymongo import MongoClient
from bson import ObjectId
from helpers.db import MONGO_URI
from datetime import datetime, timezone

client = MongoClient(MONGO_URI)
db = client['FoodFood']
recipeDB = db['recipes']

ALLOWED_FIELDS = {'title', 'description', 'is_public', 'servings',
                  'ingredients', 'steps', 'tags', 'nutrients', 'image_url'}

def editRecipe(ownerId, recipeId, changes):
    update = {k: v for k, v in changes.items() if k in ALLOWED_FIELDS}
    if not update:
        return {'status': 103}

    update['updated_at'] = datetime.now(timezone.utc)

    try:
        result = recipeDB.update_one(
            {'_id': ObjectId(recipeId), 'owner_id': ObjectId(ownerId)},
            {'$set': update}
        )
    except Exception as e:
        print(e)
        return {'status': 104}

    if result.matched_count == 0:
        if recipeDB.find_one({'_id': ObjectId(recipeId)}):
            return {'status': 101}
        return {'status': 102}

    return {'status': 0}
