from pymongo import MongoClient
from bson.objectid import ObjectId
import bcrypt

#dbHost = os.getenv('DB_HOST')

#db = pymongo.MongoClient(f"mongodb://{dbHost}/")
client = MongoClient("mongodb://172.16.1.12:27017/FoodFood")
db = client['FoodFood']
userDB = db['users']

def signin(owner_id, password):
    user = None
    try:
        user = userDB.find_one({'_id': ObjectId(owner_id)})
    except Exception as e:
        print(f"{e}")

    if user:
        if bcrypt.checkpw(password.encode(), user['password_hash'].encode()):
            return 0
        else:
            return 101
    else:
        return 102