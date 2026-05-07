from helpers.db import db
import bcrypt

userDB = db['users']

def signin(username, password):
    user = userDB.find_one({'username': username})
    if not user:
        return 101, None
    if not bcrypt.checkpw(password.encode(), user['password_hash'].encode()):
        return 101, None
    return 0, {'_id': str(user['_id']),
               'username': user['username'],
               'name': user['name'],
               'language': user.get('language', 'de'),
               'favourites': [str(f) for f in user.get('favourites', [])]}
