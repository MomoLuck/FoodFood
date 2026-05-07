from helpers.db import db
from datetime import datetime, timedelta

userDB = db['users']
recipeDB = db['recipes']
favoriteDB = db['favorites']

def get_author_of_week():
    aow = favoriteDB.aggregate([
        {
          "$match": {
                "createdAt": {"$gte": datetime.utcnow() - timedelta(weeks=1)}
            }
        },
        {
            "$group": {
                "_id": "$recipeId",
                "favoriteCount": {"$sum": 1}
            }
        },
        {
            "$sort": {"favoriteCount": -1}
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
            "$lookup": {
                "from": "users",
                "localField": "$recipe.owner_id",
                "foreignField": "_id",
                "as": "user"
            }
        },
        {
            "$project": {
                "_id": "$user._id",
                "name": "$user.name",
                "favouriteCount": 1,
                "recipeName": "$recipe.title",
            }
        }
    ])

    if aow:
        return 0, aow[0]
    else:
        return 101, {}