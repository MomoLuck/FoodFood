from bson import ObjectId
from datetime import datetime, timezone
import bcrypt
import re
from helpers.db import db

userDB = db['users']

def validPassword(p):
    if not isinstance(p, str) or len(p) < 8:
        return False
    if not re.search(r'\d', p):
        return False
    if not re.search(r'[^a-zA-Z0-9]', p):
        return False
    return True

# --- old-password verifizieren, dann neu hashen + setzen
def changePassword(userId, oldPassword, newPassword):
    try:
        uoid = ObjectId(userId)
    except Exception:
        return 103

    user = userDB.find_one({'_id': uoid})
    if not user:
        return 102

    if not bcrypt.checkpw(oldPassword.encode(), user['password_hash'].encode()):
        return 101

    if not validPassword(newPassword):
        return 103

    newHash = bcrypt.hashpw(newPassword.encode(), bcrypt.gensalt()).decode()
    try:
        userDB.update_one(
            {'_id': uoid},
            {'$set': {'password_hash': newHash, 'updated_at': datetime.now(timezone.utc)}}
        )
    except Exception as e:
        print(e)
        return 105
    return 0
