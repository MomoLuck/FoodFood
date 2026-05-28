from bson import ObjectId
from helpers.db import db

userDB = db['users']
recipeDB = db['recipes']

def getUser(userId):
    try:
        uoid = ObjectId(userId)
    except Exception:
        return 103, None
    user = userDB.find_one({'_id': uoid}, {'name': 1, 'language': 1, 'created_at': 1})
    if not user:
        return 102, None
    publicCount = recipeDB.count_documents({'owner_id': uoid, 'is_public': True})
    created = user.get('created_at')
    return 0, {
        'id':           str(user['_id']),
        'name':          user.get('name', ''),
        'publicCount':   publicCount,
        'createdAt':     created.isoformat() if created else None
    }
