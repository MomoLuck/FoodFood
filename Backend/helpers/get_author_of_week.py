from helpers.db import db
from datetime import datetime, timedelta

userDB = db['users']
recipeDB = db['recipes']
favoriteDB = db['favorites']

def get_author_of_week():
    aow = list(favoriteDB.aggregate([
        {
            "$match": {
                "createdAt": {"$gte": datetime.utcnow() - timedelta(weeks=1)}
            }
        },
        {
            "$group": {
                "_id": "$recipeId",
                "favouriteCount": {"$sum": 1}
            }
        },
        {
            "$sort": {"favouriteCount": -1}
        },
        {
            "$limit": 1
        },
        {
            "$lookup": {
                "from": "recipes",
                "localField": "_id",
                "foreignField": "_id",
                "as": "recipe"
            }
        },
        {
            "$unwind": "$recipe"
        },
        {
            "$lookup": {
                "from": "users",
                "localField": "recipe.owner_id",
                "foreignField": "_id",
                "as": "user"
            }
        },
        {
            "$unwind": "$user"
        },
        {
            "$project": {
                "_id": "$user._id",
                "name": "$user.name",
                "favouriteCount": 1,
                "recipeName": "$recipe.title"
            }
        }
    ]))

    if aow:
        return 0, aow[0]
    else:
        return 101, {}
