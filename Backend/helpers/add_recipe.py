from pymongo import MongoClient
from bson import ObjectId
from datetime import datetime, timezone
from helpers.db import MONGO_URI

# --- Recipe Insert (erweitert)
# Neue optionale Felder: image_url, nutrients
# Setzt automatisch created_at + updated_at (UTC)
# Return enthält jetzt die neue _id als String, damit das Frontend zur Detail-Seite routen kann
# Status: 0 ok, 101 Insert-Fehler (z.B. Schema-Violation)

client = MongoClient(MONGO_URI)
db = client['FoodFood']
recipeDB = db['recipes']

def addRecipe(owner_id, title, description, is_public, servings, ingredients, steps, tags, image_url=None, nutrients=None):
    try:
        now = datetime.now(timezone.utc)
        doc = {'owner_id': ObjectId(owner_id),
               'title': title,
               'description': description,
               'is_public': is_public,
               'servings': servings,
               'ingredients': ingredients,
               'steps': steps,
               'tags': tags,
               'image_url': image_url,
               'created_at': now,
               'updated_at': now}
        if nutrients is not None:
            doc['nutrients'] = nutrients
        result = recipeDB.insert_one(doc)
    except Exception as e:
        print(e)
        return {'status': 101}

    return {'status': 0, 'id': str(result.inserted_id)}
