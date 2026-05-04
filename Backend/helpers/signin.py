from pymongo import MongoClient
from helpers.db import MONGO_URI
import bcrypt

# --- Login-Funktion (geändert)
# Vorher: Parameter war owner_id (ObjectId) → Frontend kann das beim allerersten Login nicht wissen
# Jetzt: nimmt username, sucht User in DB, gibt bei Erfolg User-Dict zurück (ohne password_hash)
# Status-Codes bleiben: 0 ok, 101 falsches PW, 102 User nicht da
# Wird ab jetzt nur noch von /login aufgerufen, nicht mehr als Guard pro Request

client = MongoClient(MONGO_URI)
db = client['FoodFood']
userDB = db['users']

def signin(username, password):
    user = userDB.find_one({'username': username})

    if user:
        if bcrypt.checkpw(password.encode(), user['password_hash'].encode()):
            return {'status': 0,
                    'user': {'_id': str(user['_id']),
                             'username': user['username'],
                             'name': user['name'],
                             'language': user['language'],
                             'favourites': [str(f) for f in user.get('favourites', [])]}}
        else:
            return {'status': 101}
    else:
        return {'status': 102}
