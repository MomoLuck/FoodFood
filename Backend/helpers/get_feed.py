from helpers.db import db

recipeDB = db['recipes']

def getFeed(offset, tags=None, level=None):
    match = {'is_public': True}
    if tags:
        match['tags'] = {'$in': tags}
    if level:
        match['level'] = level

    try:
        feed = list(recipeDB.aggregate([
            {
                "$match": match
            },
            {
                "$sort": {"favouriteCount": -1, "_id": -1}
            },
            {
                "$skip": offset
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
                    "favouriteCount": {"$ifNull": ["$favouriteCount", 0]},
                    "image_url": 1,
                    "tags": 1,
                    "level": 1,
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
