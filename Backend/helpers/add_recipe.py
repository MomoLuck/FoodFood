from pymongo import MongoClient
from bson import ObjectId
from datetime import datetime, timezone
from helpers.db import MONGO_URI
import os
import random

DEFAULT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', 'Frontend', 'uploads', 'default'))

def random_default_image():
    try:
        files = [f for f in os.listdir(DEFAULT_DIR) if f.endswith('.webp')]
    except FileNotFoundError:
        return None
    if not files:
        return None
    return f'/uploads/default/{random.choice(files)}'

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
        if image_url is None:
            image_url = random_default_image()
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
