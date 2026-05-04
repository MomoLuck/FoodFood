from pymongo import MongoClient
from bson import ObjectId
from datetime import datetime, timedelta
from helpers.db import MONGO_URI
import secrets

# --- Session-Token Verwaltung (neu)
# Hält für jeden Login einen zufälligen Token in der sessions-Collection
# create_session() generiert + speichert, get_user() validiert + lädt User-Dict
# delete_session() killt einen Token (Logout)
# Tokens laufen nach 7 Tagen ab, expire wird bei jedem Lookup geprüft

client = MongoClient(MONGO_URI)
db = client['FoodFood']
sessionDB = db['sessions']
userDB = db['users']

SESSION_TTL = timedelta(days=7)

def create_session(user_id):
    token = secrets.token_urlsafe(32)
    now = datetime.utcnow()
    sessionDB.insert_one({'token': token,
                          'user_id': ObjectId(user_id),
                          'created_at': now,
                          'expires_at': now + SESSION_TTL})
    return token

def get_user(token):
    if not token:
        return None
    session = sessionDB.find_one({'token': token})
    if not session:
        return None
    if session['expires_at'] < datetime.utcnow():
        sessionDB.delete_one({'_id': session['_id']})
        return None
    user = userDB.find_one({'_id': session['user_id']})
    if not user:
        return None
    return {'_id': str(user['_id']),
            'username': user['username'],
            'name': user['name'],
            'language': user['language'],
            'favourites': [str(f) for f in user.get('favourites', [])]}

def delete_session(token):
    sessionDB.delete_one({'token': token})
