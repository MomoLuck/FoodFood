from bson import ObjectId
from datetime import datetime, timezone
from helpers.db import db
from helpers.recipe_checks import checkImage, checkLevel, checkTags, isImported

recipeDB = db['recipes']

FIELDS = {'title', 'description', 'is_public', 'servings', 'cookTime', 'level',
          'ingredients', 'steps', 'tags', 'nutrients', 'image_url'}

def editRecipe(ownerId, recipeId, changes):
    update = {k: v for k, v in changes.items() if k in FIELDS}
    if not update:
        return 103

    try:
        recipeOid = ObjectId(recipeId)
        ownerOid = ObjectId(ownerId)
    except Exception:
        return 103

    # --- typen ans schema anpassen
    try:
        if 'tags' in update: update['tags'] = checkTags(update['tags'])
        if 'level' in update: update['level'] = checkLevel(update['level'])
        if 'image_url' in update: update['image_url'] = checkImage(update['image_url'], ownerOid)
        if 'servings' in update: update['servings'] = int(update['servings'])
        if 'cookTime' in update: update['cookTime'] = int(update['cookTime'])
        if 'is_public' in update: update['is_public'] = bool(update['is_public'])
        if 'ingredients' in update:
            update['ingredients'] = [{
                'name':     i.get('name', ''),
                'amount':   float(i.get('amount', 0) or 0),
                'unit':     i.get('unit', ''),
                'category': i.get('category', 'other'),
                'group':    str(i.get('group', '')).strip()
            } for i in (update['ingredients'] or [])]
        if 'steps' in update:
            ns = []
            for s in (update['steps'] or []):
                if isinstance(s, str):
                    stepText = s.strip()
                    firstSentence = stepText.split('.')[0].strip()
                    stepTitle = ' '.join(firstSentence.split()[:4])[:30] or 'Schritt'
                    ns.append({'title': stepTitle, 'text': stepText})
                elif isinstance(s, dict):
                    stepTitle = str(s.get('title','')).strip()
                    stepText  = str(s.get('text','')).strip()
                    if not stepTitle or not stepText:
                        raise ValueError('step.title and step.text required')
                    ns.append({'title': stepTitle, 'text': stepText})
            update['steps'] = ns
    except (ValueError, TypeError):
        return 103

    # --- importiertes foto + oeffentlich geht nicht zusammen, egal welches von beiden sich aendert
    if 'is_public' in update or 'image_url' in update:
        current = recipeDB.find_one({'_id': recipeOid, 'owner_id': ownerOid}, {'is_public': 1, 'image_url': 1}) or {}
        merged = {**current, **update}
        if merged.get('is_public') and isImported(merged.get('image_url')):
            return 107

    update['updated_at'] = datetime.now(timezone.utc)

    try:
        result = recipeDB.update_one(
            {'_id': recipeOid, 'owner_id': ownerOid},
            {'$set': update}
        )
    except Exception as e:
        print(e)
        return 105

    if result.matched_count == 0:
        if recipeDB.find_one({'_id': recipeOid}):
            return 101
        return 102

    return 0
