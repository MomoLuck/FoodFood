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

def addRecipe(ownerId, title, description, isPublic, servings, cookTime, ingredients, steps, tags, imageUrl=None, nutrients=None, level=None):
    try:
        ownerOid = ObjectId(ownerId)
    except Exception:
        return 103, None

    try:
        if imageUrl is None:
            imageUrl = randomDefaultImage()
        if nutrients is None:
            nutrients = {}
        # --- ingredient.amount muss laut schema double sein, category required; group optional
        normIngredients = [{
            'name':     i.get('name', ''),
            'amount':   float(i.get('amount', 0) or 0),
            'unit':     i.get('unit', ''),
            'category': i.get('category', 'other'),
            'group':    str(i.get('group', '')).strip()
        } for i in (ingredients or [])]
        # --- steps als objekte normalisieren ({title, text}). beide felder required + non-empty.
        # --- ACHTUNG: keine lokalen vars title/text die den outer-scope `title`-param schatten!
        normSteps = []
        for s in (steps or []):
            if isinstance(s, str):
                stepText = s.strip()
                firstSentence = stepText.split('.')[0].strip()
                stepTitle = ' '.join(firstSentence.split()[:4])[:30] or 'Schritt'
                normSteps.append({'title': stepTitle, 'text': stepText})
            elif isinstance(s, dict):
                stepTitle = str(s.get('title','')).strip()
                stepText  = str(s.get('text','')).strip()
                if not stepTitle or not stepText:
                    raise ValueError('step.title and step.text required')
                normSteps.append({'title': stepTitle, 'text': stepText})
        now = datetime.now(timezone.utc)
        doc = {'owner_id': ownerOid,
               'title': title,
               'description': description,
               'is_public': bool(isPublic),
               'servings': int(servings),
               'cookTime': int(cookTime),
               'favouriteCount': 0,
               'ingredients': normIngredients,
               'steps': normSteps,
               'tags': tags,
               'image_url': imageUrl,
               'nutrients': nutrients,
               'created_at': now,
               'updated_at': now}
        if level:
            doc['level'] = level
    except (ValueError, TypeError) as e:
        print(e)
        return 103, None

    try:
        result = recipeDB.insert_one(doc)
    except Exception as e:
        print(e)
        return 105, None
    return 0, str(result.inserted_id)
