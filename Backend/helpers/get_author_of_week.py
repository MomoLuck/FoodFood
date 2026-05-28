from helpers.db import db
from datetime import datetime, timedelta, timezone

favouritesDB = db['favourites']

def _aggregate(match_stage=None):
    # --- shared pipeline: group favs -> lookup recipe + user -> top-1
    pipeline = []
    if match_stage:
        pipeline.append(match_stage)
    pipeline += [
        {"$group": {"_id": "$recipeId", "favouriteCount": {"$sum": 1}}},
        {"$sort": {"favouriteCount": -1, "_id": -1}},
        {"$lookup": {"from": "recipes", "localField": "_id", "foreignField": "_id", "as": "recipe"}},
        {"$unwind": {"path": "$recipe", "preserveNullAndEmptyArrays": False}},
        {"$lookup": {"from": "users", "localField": "recipe.owner_id", "foreignField": "_id", "as": "user"}},
        {"$unwind": {"path": "$user", "preserveNullAndEmptyArrays": False}},
        {"$limit": 1},
        {"$project": {
            "_id": 0,
            "userId":        {"$toString": "$user._id"},
            "name":          "$user.name",
            "favouriteCount": 1,
            "recipeId":      {"$toString": "$recipe._id"},
            "recipeName":    "$recipe.title",
            "recipeImage":   "$recipe.image_url"
        }}
    ]
    return list(favouritesDB.aggregate(pipeline))

def get_author_of_week():
    # --- AOW = meistgelikter rezept-owner der letzten 7 tage
    # --- fallback auf all-time top wenn das 7-tage-fenster leer ist (z.b. ruhige woche)
    try:
        cutoff = datetime.now(timezone.utc) - timedelta(weeks=1)
        aow = _aggregate({"$match": {"createdAt": {"$gte": cutoff}}})
        if not aow:
            aow = _aggregate(None)
    except Exception as e:
        print(e)
        return 105, None

    if aow:
        return 0, aow[0]
    return 102, {}
