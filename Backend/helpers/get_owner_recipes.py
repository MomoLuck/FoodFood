from pymongo import MongoClient
from bson import ObjectId
from bson.json_util import dumps, JSONOptions

#dbHost = os.getenv('DB_HOST')

#db = pymongo.MongoClient(f"mongodb://{dbHost}/")
client = MongoClient("mongodb://172.16.1.12:27017/FoodFood")
db = client['FoodFood']
recipeDB = db['recipes']

def getOwnerRecipes(owner_id):
    try:
        recipes = recipeDB.find({'owner_id': ObjectId(owner_id)})
    except:
        return {'status': 101}

    if recipes:
        json_string = dumps(list(recipes), indent=4, ensure_ascii=False)
        return {'status': 0, 'payload': json_string}
    else:
        return {'status': 102}
