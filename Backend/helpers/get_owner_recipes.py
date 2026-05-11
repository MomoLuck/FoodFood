from bson import ObjectId
from helpers.db import db

recipeDB = db['recipes']
userDB = db['users']

def getOwnerRecipes(ownerId, offset, tags=None, level=None):
    try:
        ownerOid = ObjectId(ownerId)
    except Exception:
        return 103, None
    try:
        recipes = list(recipeDB.find({'owner_id': ownerOid}).sort('created_at', -1).skip(offset*20).limit(20))
    except Exception as e:
        print(e)
        return 105, None
    if not recipes:
        return 102, []

    filter = {'owner_id': ownerOid}

    if tags:
        filter['tags'] = {'tags': {'$elemMatch': {'$in': tags}}}

    author = userDB.find_one({'_id': ownerOid}, {'name': 1})
    authorName = author['name'] if author else ''

    for r in recipes:
        r['_id'] = str(r['_id'])
        r['owner_id'] = str(r['owner_id'])
        r['favouriteCount'] = r.get('favouriteCount', 0)
        r['author'] = {'id': str(ownerOid), 'name': authorName}
        if 'created_at' in r:
            r['created_at'] = r['created_at'].isoformat()
        if 'updated_at' in r:
            r['updated_at'] = r['updated_at'].isoformat()
    return 0, recipes
