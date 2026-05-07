from helpers.db import db

recipeDB = db['recipes']

def getFeed(offset):
    feed = list(recipeDB.aggregate([
        {
            "$match": {
            'is_public': True
            }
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
            'foreignField': '_id',
            }
        },
        {
            "$project": {
                "_id": 1,
                "title": 1,
                "cookTime": 1,
                "favouriteCount": 1,
                "imageUrl": 1,
                "author": {
                    "id": "$author._id",
                    "name": "$author.name"
                }
            }
        }
    ]).sort("favouriteCount", -1))
    if feed:
        return 0, feed
    else:
        return 101, []