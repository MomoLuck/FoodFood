from helpers.db import db
from datetime import datetime, timedelta, timezone

favouritesDB = db['favourites']

def get_author_of_week():
    try:
        aow = list(favouritesDB.aggregate([
            {
                "$match": {
                    "createdAt": {"$gte": datetime.now(timezone.utc) - timedelta(weeks=1)}
                }
            },
            {
                "$group": {
                    "_id": "$recipeId",
                    "favouriteCount": {"$sum": 1}
                }
            },
            {
                "$sort": {"favouriteCount": -1, "_id": -1}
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
                "$unwind": {"path": "$recipe", "preserveNullAndEmptyArrays": False}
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
                "$unwind": {"path": "$user", "preserveNullAndEmptyArrays": False}
            },
            {
                "$limit": 1
            },
            {
                "$project": {
                    "_id": 0,
                    "userId": {"$toString": "$user._id"},
                    "name": "$user.name",
                    "favouriteCount": 1,
                    "recipeId": {"$toString": "$recipe._id"},
                    "recipeName": "$recipe.title",
                    "recipeImage": "$recipe.image_url"
                }
            }
        ]))
    except Exception as e:
        print(e)
        return 105, None

    if aow:
        return 0, aow[0]
    return 102, {}
