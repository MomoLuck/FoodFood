from bson import ObjectId
from helpers.db import db

recipeDB = db['recipes']

def getOwnerRecipes(ownerId):
    try:
        ownerOid = ObjectId(ownerId)
    except Exception:
        return 101, None
    try:
        recipes = list(recipeDB.find({'owner_id': ownerOid}).sort('created_at', -1))
    except Exception as e:
        print(e)
        return 101, None
    if not recipes:
        return 102, None
    for r in recipes:
        r['_id'] = str(r['_id'])
        r['owner_id'] = str(r['owner_id'])
        r['favouriteCount'] = r.get('favouriteCount', 0)
        if 'created_at' in r:
            r['created_at'] = r['created_at'].isoformat()
        if 'updated_at' in r:
            r['updated_at'] = r['updated_at'].isoformat()
    return 0, recipes
