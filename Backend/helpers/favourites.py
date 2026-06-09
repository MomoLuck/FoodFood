from bson import ObjectId
from datetime import datetime, timezone
from pymongo import ReturnDocument
from pymongo.errors import DuplicateKeyError
from helpers.db import db

favouritesDB = db['favourites']
recipeDB = db['recipes']


# --- fav anlegen
def addFavourite(userId, recipeId):
    try:
        userOid = ObjectId(userId)
        recipeOid = ObjectId(recipeId)
    except Exception:
        return 103, None

    # --- nur oeffentliche oder eigene rezepte favorisierbar (sonst koennte man fremde private rezepte ueber getfavourites mitlesen)
    recipe = recipeDB.find_one({'_id': recipeOid}, {'is_public': 1, 'owner_id': 1})
    if recipe is None:
        return 102, None
    if not recipe.get('is_public') and recipe.get('owner_id') != userOid:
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


# --- fav weg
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


# --- favs des users als rezept-liste
def getUserFavourites(userId):
    try:
        userOid = ObjectId(userId)
    except Exception:
        return 103, None

    try:
        favs = list(favouritesDB.aggregate([
            {"$match": {"userId": userOid}},
            {"$sort":  {"createdAt": -1}},
            {"$lookup": {
                "from": "recipes",
                "localField": "recipeId",
                "foreignField": "_id",
                "as": "recipe"
            }},
            {"$unwind": {"path": "$recipe", "preserveNullAndEmptyArrays": False}},
            {"$lookup": {
                "from": "users",
                "localField": "recipe.owner_id",
                "foreignField": "_id",
                "as": "author"
            }},
            {"$unwind": {"path": "$author", "preserveNullAndEmptyArrays": True}},
            {"$replaceRoot": {"newRoot": {"$mergeObjects": ["$recipe", {"_author": "$author"}]}}},
            # --- nur public oder eigene (falls ein favorisiertes rezept nachtraeglich privat wurde -> nicht mehr lesbar)
            {"$match": {"$or": [{"is_public": True}, {"owner_id": userOid}]}},
            {"$project": {
                "_id":             {"$toString": "$_id"},
                "owner_id":        {"$toString": "$owner_id"},
                "title":            1,
                "description":      1,
                "cookTime":         1,
                "favouriteCount": {"$ifNull": ["$favouriteCount", 0]},
                "image_url":        1,
                "tags":             1,
                "level":            1,
                "is_public":        1,
                "ingredients":      1,
                "steps":            1,
                "author": {
                    "id":   {"$toString": "$_author._id"},
                    "name": "$_author.name"
                }
            }}
        ]))
    except Exception as e:
        print(e)
        return 105, None

    if not favs:
        return 102, []
    return 0, favs
