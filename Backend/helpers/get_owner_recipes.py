from pymongo import MongoClient
from bson import ObjectId
from helpers.db import MONGO_URI


client = MongoClient(MONGO_URI)
db = client['FoodFood']
recipeDB = db['recipes']

def getOwnerRecipes(owner_id):
    try:
        recipes = list(recipeDB.find({'owner_id': ObjectId(owner_id)}).sort('created_at', -1))
    except Exception as e:
        print(e)
        return 101, None

    if not recipes:
        return 102, None

    for r in recipes:
        r['_id'] = str(r['_id'])
        r['owner_id'] = str(r['owner_id'])
        if 'created_at' in r:
            r['created_at'] = r['created_at'].isoformat()
        if 'updated_at' in r:
            r['updated_at'] = r['updated_at'].isoformat()
    return 0, recipes
