from bson import ObjectId
from datetime import datetime, timedelta, timezone
from helpers.db import db
import secrets

sessionDB = db['sessions']
userDB = db['users']

SESSION_TTL = timedelta(days=7)

def createSession(userId):
    try:
        userOid = ObjectId(userId)
    except Exception:
        return None
    token = secrets.token_urlsafe(32)
    now = datetime.now(timezone.utc)
    sessionDB.insert_one({'token': token,
                          'user_id': userOid,
                          'created_at': now,
                          'expires_at': now + SESSION_TTL})
    return token

# --- session-lookup mit sliding expiry: bei jedem auth-hit verlaengern
def getUser(token):
    if not token:
        return None
    session = sessionDB.find_one({'token': token})
    if not session:
        return None
    now = datetime.now(timezone.utc)
    if session['expires_at'] < now:
        sessionDB.delete_one({'_id': session['_id']})
        return None
    user = userDB.find_one({'_id': session['user_id']})
    if not user:
        sessionDB.delete_many({'user_id': session['user_id']})
        return None

    # --- expires_at nach vorne schieben (sliding)
    sessionDB.update_one({'_id': session['_id']}, {'$set': {'expires_at': now + SESSION_TTL}})

    return {'_id': str(user['_id']),
            'username':   user['username'],
            'name':       user['name'],
            'language':   user.get('language', 'de'),
            'unitSystem': user.get('unitSystem', 'metric')}

def deleteSession(token):
    sessionDB.delete_one({'token': token})
