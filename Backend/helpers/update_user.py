from bson import ObjectId
from datetime import datetime, timezone
from helpers.db import db

userDB = db['users']

# --- name + language + preferences (defaultServings, unitSystem, aiProvider, aiApiKey)
def updateUserProfile(userId, changes):
    try:
        uoid = ObjectId(userId)
    except Exception:
        return 103

    # --- nur whitelisted felder durchlassen
    allowed = {}
    if 'name' in changes and isinstance(changes['name'], str) and 3 <= len(changes['name'].strip()) <= 50:
        allowed['name'] = changes['name'].strip()
    if 'language' in changes and changes['language'] in ('de','en','fr','it','es'):
        allowed['language'] = changes['language']
    if 'defaultServings' in changes:
        try:
            v = int(changes['defaultServings'])
            if 1 <= v <= 99:
                allowed['defaultServings'] = v
        except (TypeError, ValueError):
            pass
    if 'unitSystem' in changes and changes['unitSystem'] in ('metric','imperial'):
        allowed['unitSystem'] = changes['unitSystem']
    if 'aiProvider' in changes and changes['aiProvider'] in ('openai','gemini','claude','grok',''):
        allowed['aiProvider'] = changes['aiProvider']
    if 'aiApiKey' in changes and isinstance(changes['aiApiKey'], str):
        allowed['aiApiKey'] = changes['aiApiKey'][:512]

    if not allowed:
        return 103

    allowed['updated_at'] = datetime.now(timezone.utc)

    try:
        result = userDB.update_one({'_id': uoid}, {'$set': allowed})
    except Exception as e:
        print(e)
        return 105
    if result.matched_count == 0:
        return 102
    return 0


# --- username separat weil unique-index
def updateUsername(userId, newUsername):
    try:
        uoid = ObjectId(userId)
    except Exception:
        return 103
    if not isinstance(newUsername, str) or not (3 <= len(newUsername) <= 20):
        return 103

    # --- ist der neue username schon vergeben?
    existing = userDB.find_one({'username': newUsername})
    if existing and existing['_id'] != uoid:
        return 104

    try:
        result = userDB.update_one(
            {'_id': uoid},
            {'$set': {'username': newUsername, 'updated_at': datetime.now(timezone.utc)}}
        )
    except Exception as e:
        print(e)
        return 105
    if result.matched_count == 0:
        return 102
    return 0
