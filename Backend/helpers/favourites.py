from bson import ObjectId
from datetime import datetime, timezone
from pymongo import ReturnDocument
from pymongo.errors import DuplicateKeyError
from helpers.db import db

favouritesDB = db['favourites']
recipeDB = db['recipes']


# --- favouriten: junction-eintrag + recipe.favouriteCount inkrementieren
def addFavourite(userId, recipeId):
    try:
        userOid = ObjectId(userId)
        recipeOid = ObjectId(recipeId)
    except Exception:
        return 103, None

    if recipeDB.find_one({'_id': recipeOid}) is None:
        return 102, None

    try:
        favouritesDB.insert_one({
            'userId': userOid,
            'recipeId': recipeOid,
            'createdAt': datetime.now(timezone.utc)
        })
    except DuplicateKeyError:
        return 104, None
    except Exception as e:
        print(e)
        return 105, None

    updated = recipeDB.find_one_and_update(
        {'_id': recipeOid},
        {'$inc': {'favouriteCount': 1}},
        return_document=ReturnDocument.AFTER
    )
    return 0, updated.get('favouriteCount', 0) if updated else 0


# --- unfav: junction-eintrag loeschen + recipe.favouriteCount dekrementieren
def removeFavourite(userId, recipeId):
    try:
        userOid = ObjectId(userId)
        recipeOid = ObjectId(recipeId)
    except Exception:
        return 103, None

    result = favouritesDB.delete_one({'userId': userOid, 'recipeId': recipeOid})
    if result.deleted_count == 0:
        return 102, None

    updated = recipeDB.find_one_and_update(
        {'_id': recipeOid},
        {'$inc': {'favouriteCount': -1}},
        return_document=ReturnDocument.AFTER
    )
    return 0, updated.get('favouriteCount', 0) if updated else 0


# --- alle eigenen favouriten als rezept-liste (neueste fav zuerst)
def getUserFavourites(userId):
    try:
        userOid = ObjectId(userId)
    except Exception:
        return 103, None

    favs = list(favouritesDB.find({'userId': userOid}).sort('createdAt', -1))
    if not favs:
        return 102, []

    recipeOidsInOrder = [f['recipeId'] for f in favs]
    recipes = list(recipeDB.find({'_id': {'$in': recipeOidsInOrder}}))

    byId = {r['_id']: r for r in recipes}
    ordered = [byId[oid] for oid in recipeOidsInOrder if oid in byId]

    for r in ordered:
        r['_id'] = str(r['_id'])
        r['owner_id'] = str(r['owner_id'])
        r['favouriteCount'] = r.get('favouriteCount', 0)
        if 'created_at' in r:
            r['created_at'] = r['created_at'].isoformat()
        if 'updated_at' in r:
            r['updated_at'] = r['updated_at'].isoformat()
    return 0, ordered
