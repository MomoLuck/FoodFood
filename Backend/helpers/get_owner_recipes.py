from bson import ObjectId
from helpers.db import db
from helpers.search_utils import buildSearchRegex

recipeDB = db['recipes']

def getOwnerRecipes(ownerId, offset, tags=None, level=None, q=None, cookTimeMax=None):
    try:
        ownerOid = ObjectId(ownerId)
    except Exception:
        return 103, None

    filter = {'owner_id': ownerOid}
    if tags:
        filter['tags'] = {'$in': tags}
    if level:
        filter['level'] = level
    if cookTimeMax:
        filter['cookTime'] = {'$lte': cookTimeMax}
    if q:
        rx = buildSearchRegex(q)
        filter['$or'] = [
            {'title':            {'$regex': rx, '$options': 'i'}},
            {'ingredients.name': {'$regex': rx, '$options': 'i'}}
        ]

    try:
        recipes = list(recipeDB.find(filter).sort('created_at', -1).skip(offset*20).limit(20))
    except Exception as e:
        print(e)
        return 105, None
    if not recipes:
        return 102, []

    for r in recipes:
        r['_id'] = str(r['_id'])
        r['owner_id'] = str(r['owner_id'])
        r['favouriteCount'] = r.get('favouriteCount', 0)
        if 'created_at' in r:
            r['created_at'] = r['created_at'].isoformat()
        if 'updated_at' in r:
            r['updated_at'] = r['updated_at'].isoformat()
    return 0, recipes
