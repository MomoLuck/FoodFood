from bson import ObjectId
from datetime import datetime, timezone
from helpers.db import db

recipeDB = db['recipes']

FIELDS = {'title', 'description', 'is_public', 'servings', 'cookTime',
          'ingredients', 'steps', 'tags', 'nutrients', 'image_url'}

def editRecipe(ownerId, recipeId, changes):
    update = {k: v for k, v in changes.items() if k in FIELDS}
    if not update:
        return 103

    try:
        recipeOid = ObjectId(recipeId)
        ownerOid = ObjectId(ownerId)
    except Exception:
        return 102

    update['updated_at'] = datetime.now(timezone.utc)

    try:
        result = recipeDB.update_one(
            {'_id': recipeOid, 'owner_id': ownerOid},
            {'$set': update}
        )
    except Exception as e:
        print(e)
        return 104

    if result.matched_count == 0:
        if recipeDB.find_one({'_id': recipeOid}):
            return 101
        return 102

    return 0
