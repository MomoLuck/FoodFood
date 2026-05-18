from bson import ObjectId
from helpers.db import db
from helpers.search_utils import buildSearchRegex

recipeDB = db['recipes']

def getFeed(offset, tags=None, level=None, q=None, cookTimeMax=None, authorId=None):
    match = {'is_public': True}
    if tags:
        match['tags'] = {'$in': tags}
    if level:
        match['level'] = level
    if cookTimeMax:
        match['cookTime'] = {'$lte': cookTimeMax}
    if authorId:
        try:
            match['owner_id'] = ObjectId(authorId)
        except Exception:
            return 103, None
    if q:
        rx = buildSearchRegex(q)
        match['$or'] = [
            {'title':            {'$regex': rx, '$options': 'i'}},
            {'ingredients.name': {'$regex': rx, '$options': 'i'}}
        ]

    try:
        feed = list(recipeDB.aggregate([
            {
                "$match": match
            },
            {
                "$sort": {"favouriteCount": -1, "_id": -1}
            },
            {
                "$skip": offset * 20
            },
            {
                "$limit": 20
            },
            {
                "$lookup": {
                    'from': 'users',
                    'as': 'author',
                    'localField': 'owner_id',
                    'foreignField': '_id'
                }
            },
            {
                "$unwind": {"path": "$author", "preserveNullAndEmptyArrays": True}
            },
            {
                "$project": {
                    "_id": {"$toString": "$_id"},
                    "title": 1,
                    "description": 1,
                    "cookTime": 1,
                    "servings": 1,
                    "favouriteCount": {"$ifNull": ["$favouriteCount", 0]},
                    "image_url": 1,
                    "tags": 1,
                    "level": 1,
                    "is_public": 1,
                    "author": {
                        "id": {"$toString": "$author._id"},
                        "name": "$author.name"
                    }
                }
            }
        ]))
    except Exception as e:
        print(e)
        return 105, None
    return 0, feed
