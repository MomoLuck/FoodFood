from bson import ObjectId
from datetime import datetime, timezone
from helpers.db import db
from helpers.key_crypto import encryptKey

userDB = db['users']

# --- name + language + preferences
def updateUserProfile(userId, changes):
    try:
        uoid = ObjectId(userId)
    except Exception:
        return 103

    allowed = {}
    if 'name' in changes and isinstance(changes['name'], str) and 3 <= len(changes['name'].strip()) <= 50:
        allowed['name'] = changes['name'].strip()
    if 'language' in changes and changes['language'] in ('de','en','fr','it','es'):
        allowed['language'] = changes['language']
    if 'unitSystem' in changes and changes['unitSystem'] in ('metric','imperial'):
        allowed['unitSystem'] = changes['unitSystem']
    if 'aiProvider' in changes and changes['aiProvider'] in ('openai','gemini','claude','grok',''):
        allowed['aiProvider'] = changes['aiProvider']
    if 'aiModel' in changes and isinstance(changes['aiModel'], str):
        allowed['aiModel'] = changes['aiModel'][:80]
    if 'aiApiKey' in changes and isinstance(changes['aiApiKey'], str):
        try:
            allowed['aiApiKey'] = encryptKey(changes['aiApiKey'][:512])
        except (OSError, ValueError) as e:
            print(f'api-key encrypt failed: {type(e).__name__}')
            return 105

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


def updateUsername(userId, newUsername):
    try:
        uoid = ObjectId(userId)
    except Exception:
        return 103
    if not isinstance(newUsername, str) or not (3 <= len(newUsername) <= 20):
        return 103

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
