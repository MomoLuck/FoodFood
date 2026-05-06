from bson import ObjectId
from datetime import datetime, timezone
from helpers.db import db
import os
import random

recipeDB = db['recipes']

DEFAULT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', 'Frontend', 'uploads', 'default'))

def randomDefaultImage():
    try:
        files = [f for f in os.listdir(DEFAULT_DIR) if f.endswith('.webp')]
    except FileNotFoundError:
        return None
    if not files:
        return None
    return f'/uploads/default/{random.choice(files)}'

def addRecipe(ownerId, title, description, isPublic, servings, cookTime, ingredients, steps, tags, imageUrl=None, nutrients=None):
    try:
        ownerOid = ObjectId(ownerId)
    except Exception:
        return 101, None
    try:
        if imageUrl is None:
            imageUrl = randomDefaultImage()
        if nutrients is None:
            nutrients = {}
        now = datetime.now(timezone.utc)
        doc = {'owner_id': ownerOid,
               'title': title,
               'description': description,
               'is_public': isPublic,
               'servings': servings,
               'cookTime': cookTime,
               'favoriteCount': 0,
               'ingredients': ingredients,
               'steps': steps,
               'tags': tags,
               'image_url': imageUrl,
               'nutrients': nutrients,
               'created_at': now,
               'updated_at': now}
        result = recipeDB.insert_one(doc)
    except Exception as e:
        print(e)
        return 101, None
    return 0, str(result.inserted_id)
