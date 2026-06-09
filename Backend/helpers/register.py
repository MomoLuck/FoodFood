from helpers.db import db
from datetime import datetime, timezone
import bcrypt
import re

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
    # --- username 3-20 zeichen (gleiche regel wie beim umbenennen)
    if not isinstance(username, str) or not (3 <= len(username) <= 20):
        return 103, None
    if not validPassword(password):
        return 103, None
    if userDB.find_one({'username': username}):
        return 104, None
    try:
        now = datetime.now(timezone.utc)
        passwordHash = bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()
        result = userDB.insert_one({
            'name': name,
            'username': username,
            'password_hash': passwordHash,
            'language': language,
            'created_at': now,
            'updated_at': now
        })
    except Exception as e:
        print(e)
        return 105, None
    return 0, {'_id': str(result.inserted_id),
               'username':   username,
               'name':       name,
               'language':   language,
               'unitSystem': 'metric'}
