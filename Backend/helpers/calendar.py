from bson import ObjectId
from datetime import datetime, timedelta, timezone
from helpers.db import db

calendarDB = db['calendar']
recipeDB = db['recipes']

def parseDate(s):
    if not isinstance(s, str):
        return None
    try:
        d = datetime.strptime(s[:10], '%Y-%m-%d')
        return d.replace(tzinfo=timezone.utc)
    except Exception:
        return None

ALLOWED_MEAL = ('breakfast', 'lunch', 'dinner', 'other')


def getWeek(userId, startDateStr):
    try:
        uoid = ObjectId(userId)
    except Exception:
        return 103, None

    start = parseDate(startDateStr)
    if not start:
        return 103, None
    end = start + timedelta(days=7)

    try:
        days = list(calendarDB.find({
            'user_id': uoid,
            'date': {'$gte': start, '$lt': end}
        }))
    except Exception as e:
        print(e)
        return 105, None

    recipeIds = []
    for d in days:
        for p in d.get('planned_recipes', []):
            recipeIds.append(p['recipe_id'])
    recipes = {}
    if recipeIds:
        for r in recipeDB.find({'_id': {'$in': recipeIds}}, {'title': 1, 'image_url': 1, 'cookTime': 1}):
            recipes[r['_id']] = r

    out = []
    byDate = {d['date'].date().isoformat(): d for d in days}
    for i in range(7):
        day = start + timedelta(days=i)
        key = day.date().isoformat()
        existing = byDate.get(key)
        planned = []
        if existing:
            for p in existing.get('planned_recipes', []):
                r = recipes.get(p['recipe_id'])
                planned.append({
                    'recipeId':  str(p['recipe_id']),
                    'mealType':  p['meal_type'],
                    'title':     r.get('title') if r else '(gelöscht)',
                    'image_url': r.get('image_url') if r else None,
                    'cookTime':  r.get('cookTime') if r else None
                })
        out.append({'date': key, 'planned_recipes': planned})
    return 0, out


# --- meal hinzufuegen
def addMeal(userId, dateStr, recipeId, mealType):
    try:
        uoid = ObjectId(userId)
        roid = ObjectId(recipeId)
    except Exception:
        return 103
    d = parseDate(dateStr)
    if not d or mealType not in ALLOWED_MEAL:
        return 103
    # --- nur oeffentliche oder eigene rezepte planbar (sonst leakt der titel fremder privater rezepte ueber getweek)
    recipe = recipeDB.find_one({'_id': roid}, {'is_public': 1, 'owner_id': 1})
    if recipe is None:
        return 102
    if not recipe.get('is_public') and recipe.get('owner_id') != uoid:
        return 102

    now = datetime.now(timezone.utc)
    try:
        existing = calendarDB.find_one({'user_id': uoid, 'date': d})
        if existing:
            for p in existing.get('planned_recipes', []):
                if p['recipe_id'] == roid and p['meal_type'] == mealType:
                    return 104
            calendarDB.update_one(
                {'_id': existing['_id']},
                {'$push': {'planned_recipes': {'recipe_id': roid, 'meal_type': mealType}},
                 '$set':  {'updated_at': now}}
            )
        else:
            calendarDB.insert_one({
                'user_id': uoid,
                'date': d,
                'planned_recipes': [{'recipe_id': roid, 'meal_type': mealType}],
                'created_at': now,
                'updated_at': now
            })
    except Exception as e:
        print(e)
        return 105
    return 0


# --- meal entfernen
def removeMeal(userId, dateStr, recipeId, mealType):
    try:
        uoid = ObjectId(userId)
        roid = ObjectId(recipeId)
    except Exception:
        return 103
    d = parseDate(dateStr)
    if not d or mealType not in ALLOWED_MEAL:
        return 103

    try:
        result = calendarDB.update_one(
            {'user_id': uoid, 'date': d},
            {'$pull': {'planned_recipes': {'recipe_id': roid, 'meal_type': mealType}},
             '$set':  {'updated_at': datetime.now(timezone.utc)}}
        )
    except Exception as e:
        print(e)
        return 105
    if result.matched_count == 0:
        return 102
    return 0


# --- meal verschieben
def moveMeal(userId, fromDateStr, toDateStr, recipeId, mealType):
    code = removeMeal(userId, fromDateStr, recipeId, mealType)
    if code != 0:
        return code
    return addMeal(userId, toDateStr, recipeId, mealType)


# --- ganzen tag setzen (geordnete liste) -> reorder + meal-type
def setDay(userId, dateStr, items):
    try:
        uoid = ObjectId(userId)
    except Exception:
        return 103
    d = parseDate(dateStr)
    if not d or not isinstance(items, list):
        return 103
    planned = []
    for it in items:
        if not isinstance(it, dict):
            return 103
        mt = it.get('mealType', 'other')
        if mt not in ALLOWED_MEAL:
            mt = 'other'
        try:
            roid = ObjectId(it.get('recipeId'))
        except Exception:
            return 103
        planned.append({'recipe_id': roid, 'meal_type': mt})

    # --- alle gesetzten rezepte muessen oeffentlich oder eigen sein (sonst koennte man fremde private rezepte hier reinschmuggeln + titel ueber getweek lesen)
    rids = [pp['recipe_id'] for pp in planned]
    if rids:
        accessible = set(r['_id'] for r in recipeDB.find(
            {'_id': {'$in': rids}, '$or': [{'is_public': True}, {'owner_id': uoid}]}, {'_id': 1}))
        if any(pp['recipe_id'] not in accessible for pp in planned):
            return 103

    now = datetime.now(timezone.utc)
    try:
        if not planned:
            calendarDB.delete_one({'user_id': uoid, 'date': d})
            return 0
        calendarDB.update_one(
            {'user_id': uoid, 'date': d},
            {'$set': {'planned_recipes': planned, 'updated_at': now},
             '$setOnInsert': {'created_at': now}},
            upsert=True
        )
    except Exception as e:
        print(e)
        return 105
    return 0
