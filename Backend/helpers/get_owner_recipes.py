from pymongo import MongoClient
from bson import ObjectId
from helpers.db import MONGO_URI

# --- Recipes des Owners abrufen (überarbeitet)
# Cursor-Bug gefixt: vorher war if recipes immer True (Cursor ist truthy ohne fetch)
# Sortiert nach created_at absteigend (neueste zuerst)
# Payload jetzt Liste von Dicts statt JSON-String, IDs zu Strings, Dates zu ISO-Format
# Frontend braucht dadurch keinen extra-Parser für Mongo-Extended-JSON mehr

client = MongoClient(MONGO_URI)
db = client['FoodFood']
recipeDB = db['recipes']

def getOwnerRecipes(owner_id):
    try:
        recipes = list(recipeDB.find({'owner_id': ObjectId(owner_id)}).sort('created_at', -1))
    except Exception as e:
        print(e)
        return {'status': 101}

    if recipes:
        for r in recipes:
            r['_id'] = str(r['_id'])
            r['owner_id'] = str(r['owner_id'])
            if 'created_at' in r:
                r['created_at'] = r['created_at'].isoformat()
            if 'updated_at' in r:
                r['updated_at'] = r['updated_at'].isoformat()
        return {'status': 0, 'payload': recipes}
    else:
        return {'status': 102}
