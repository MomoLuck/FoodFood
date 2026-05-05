from pymongo import MongoClient
from helpers.db import MONGO_URI
import bcrypt


client = MongoClient(MONGO_URI)
db = client['FoodFood']
userDB = db['users']

def signin(username, password):
    user = userDB.find_one({'username': username})
    if not user:
        return 102, None
    if not bcrypt.checkpw(password.encode(), user['password_hash'].encode()):
        return 101, None
    return 0, {'_id': str(user['_id']),
               'username': user['username'],
               'name': user['name'],
               'language': user['language'],
               'favourites': [str(f) for f in user.get('favourites', [])]}
