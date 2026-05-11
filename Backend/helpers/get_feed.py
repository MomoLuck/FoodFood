from helpers.db import db

recipeDB = db['recipes']

def getFeed(offset, tags=None, level=None):
    match = {"$match": {'is_public': True}}
    if tags:
        match['tags'] = {'$in': tags}

    if level:
        match['level'] = level
    

    feed = list(recipeDB.aggregate([
        match,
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
                "cookTime": 1,
                "favouriteCount": 1,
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
    return 0, feed
