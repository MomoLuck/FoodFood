from bson import ObjectId
from datetime import datetime, timedelta, timezone
from helpers.db import db

shoppingDB = db['shopping_lists']
extrasDB   = db['shopping_extras']
calendarDB = db['calendar']
recipeDB   = db['recipes']

# --- alle shopping_lists des users + zugehoerige rezept-meta 
def getListsForUser(userId):
    try:
        uoid = ObjectId(userId)
    except Exception:
        return 103, None
    try:
        lists = list(shoppingDB.find({'user_id': uoid}).sort('created_at', -1))
    except Exception as e:
        print(e)
        return 105, None

    if not lists:
        return 0, []

    rids = [l['recipe_id'] for l in lists]
    recipes = {r['_id']: r for r in recipeDB.find({'_id': {'$in': rids}}, {'title': 1, 'image_url': 1})}

    out = []
    for l in lists:
        r = recipes.get(l['recipe_id'])
        out.append({
            'id':         str(l['_id']),
            'recipeId':   str(l['recipe_id']),
            'recipeTitle': r.get('title') if r else '(gelöscht)',
            'recipeImage': r.get('image_url') if r else None,
            'servings':   l.get('servings', 1),
            'items':      l.get('items', []),
            'created_at': l['created_at'].isoformat() if 'created_at' in l else None
        })
    return 0, out


def _scaleItems(recipe, targetServings):
    base = max(1, int(recipe.get('servings', 1)))
    ratio = targetServings / base
    items = []
    for i in recipe.get('ingredients', []):
        items.append({
            'name':     i.get('name', ''),
            'amount':   float(i.get('amount', 0)) * ratio,
            'unit':     i.get('unit', ''),
            'category': i.get('category', 'other'),
            'checked':  False
        })
    return items


# --- liste fuer ein rezept neu erstellen (replace bestehende)
def generateForRecipe(userId, recipeId, servings):
    try:
        uoid = ObjectId(userId)
        roid = ObjectId(recipeId)
        srv = max(1, int(servings))
    except Exception:
        return 103, None

    recipe = recipeDB.find_one({'_id': roid})
    # --- nur oeffentliche oder eigene rezepte (sonst sind fremde private rezepte ueber die liste lesbar)
    if not recipe or (not recipe.get('is_public') and recipe.get('owner_id') != uoid):
        return 102, None

    items = _scaleItems(recipe, srv)
    if not items:
        return 103, None

    now = datetime.now(timezone.utc)
    try:
        shoppingDB.delete_many({'user_id': uoid, 'recipe_id': roid})
        result = shoppingDB.insert_one({
            'user_id':    uoid,
            'recipe_id':  roid,
            'servings':   srv,
            'items':      items,
            'created_at': now,
            'updated_at': now
        })
    except Exception as e:
        print(e)
        return 105, None
    return 0, str(result.inserted_id)


# --- aus woche: jede geplante rezept-instanz wird zu einer shopping_list
def generateForWeek(userId, startDateStr, days=7):
    try:
        uoid = ObjectId(userId)
    except Exception:
        return 103, 0
    try:
        start = datetime.strptime(startDateStr[:10], '%Y-%m-%d').replace(tzinfo=timezone.utc)
    except Exception:
        return 103, 0
    try:
        days = max(1, min(31, int(days)))
    except (TypeError, ValueError):
        days = 7
    end = start + timedelta(days=days)

    days = list(calendarDB.find({'user_id': uoid, 'date': {'$gte': start, '$lt': end}}))
    created = 0
    for d in days:
        for p in d.get('planned_recipes', []):
            rid = p['recipe_id']
            recipe = recipeDB.find_one({'_id': rid})
            if not recipe:
                continue
            srv = recipe.get('servings', 1)
            code, _ = generateForRecipe(userId, str(rid), srv)
            if code == 0:
                created += 1
    return 0, created


def toggleItem(userId, listId, itemIndex):
    try:
        uoid = ObjectId(userId)
        loid = ObjectId(listId)
        idx = int(itemIndex)
    except Exception:
        return 103

    doc = shoppingDB.find_one({'_id': loid, 'user_id': uoid})
    if not doc:
        return 102
    items = doc.get('items', [])
    if idx < 0 or idx >= len(items):
        return 103

    items[idx]['checked'] = not items[idx].get('checked', False)
    try:
        shoppingDB.update_one({'_id': loid}, {'$set': {'items': items, 'updated_at': datetime.now(timezone.utc)}})
    except Exception as e:
        print(e)
        return 105
    return 0


def deleteList(userId, listId):
    try:
        uoid = ObjectId(userId)
        loid = ObjectId(listId)
    except Exception:
        return 103
    result = shoppingDB.delete_one({'_id': loid, 'user_id': uoid})
    if result.deleted_count == 0:
        return 102
    return 0


# --- alle rezept-listen des users weg
def clearAll(userId):
    try:
        uoid = ObjectId(userId)
    except Exception:
        return 103, 0
    try:
        result = shoppingDB.delete_many({'user_id': uoid})
    except Exception as e:
        print(e)
        return 105, 0
    return 0, result.deleted_count


# --- alle abgehakten items aus allen listen entfernen
def clearChecked(userId):
    try:
        uoid = ObjectId(userId)
    except Exception:
        return 103, 0

    affected = 0
    for doc in shoppingDB.find({'user_id': uoid}):
        kept = [i for i in doc.get('items', []) if not i.get('checked')]
        if len(kept) != len(doc.get('items', [])):
            if kept:
                shoppingDB.update_one({'_id': doc['_id']}, {'$set': {'items': kept, 'updated_at': datetime.now(timezone.utc)}})
            else:
                shoppingDB.delete_one({'_id': doc['_id']})
            affected += 1

    extrasDB.delete_many({'user_id': uoid, 'checked': True})
    return 0, affected


# --- extras
def getExtras(userId):
    try:
        uoid = ObjectId(userId)
    except Exception:
        return 103, None
    items = list(extrasDB.find({'user_id': uoid}).sort('created_at', 1))
    return 0, [{
        'id':      str(e['_id']),
        'name':    e['name'],
        'amount':  e.get('amount', 0),
        'unit':    e.get('unit', ''),
        'checked': e.get('checked', False)
    } for e in items]

def addExtra(userId, name, amount=None, unit=''):
    try:
        uoid = ObjectId(userId)
    except Exception:
        return 103, None
    if not isinstance(name, str) or not name.strip():
        return 103, None
    try:
        amt = float(amount) if amount not in (None, '') else 0.0
    except (TypeError, ValueError):
        amt = 0.0
    result = extrasDB.insert_one({
        'user_id':    uoid,
        'name':       name.strip()[:120],
        'amount':     amt,
        'unit':       (unit or '').strip()[:20] if isinstance(unit, str) else '',
        'checked':    False,
        'created_at': datetime.now(timezone.utc)
    })
    return 0, str(result.inserted_id)

def toggleExtra(userId, extraId):
    try:
        uoid = ObjectId(userId)
        eoid = ObjectId(extraId)
    except Exception:
        return 103
    doc = extrasDB.find_one({'_id': eoid, 'user_id': uoid})
    if not doc:
        return 102
    extrasDB.update_one({'_id': eoid}, {'$set': {'checked': not doc.get('checked', False)}})
    return 0

def removeExtra(userId, extraId):
    try:
        uoid = ObjectId(userId)
        eoid = ObjectId(extraId)
    except Exception:
        return 103
    result = extrasDB.delete_one({'_id': eoid, 'user_id': uoid})
    if result.deleted_count == 0:
        return 102
    return 0
