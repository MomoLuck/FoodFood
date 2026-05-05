from pymongo import MongoClient
from helpers.db import MONGO_URI
from datetime import datetime
import bcrypt
import re

client = MongoClient(MONGO_URI)
db = client['FoodFood']
userDB = db['users']

def validPassword(password):
    if not isinstance(password, str) or len(password) < 8:
        return False
    if not re.search(r'\d', password):
        return False
    if not re.search(r'[^a-zA-Z0-9]', password):
        return False
    return True

def registerUser(name, username, password, language='de'):
    if not validPassword(password):
        return 102, None
    if userDB.find_one({'username': username}):
        return 101, None
    try:
        now = datetime.utcnow()
        password_hash = bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()
        result = userDB.insert_one({
            'name': name,
            'username': username,
            'password_hash': password_hash,
            'favourites': [],
            'language': language,
            'created_at': now,
            'updated_at': now
        })
    except Exception as e:
        print(e)
        return 103, None
    return 0, {'_id': str(result.inserted_id),
               'username': username,
               'name': name,
               'language': language,
               'favourites': []}
