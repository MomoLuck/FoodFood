from pymongo import MongoClient
from bson import ObjectId

#dbHost = os.getenv('DB_HOST')

#db = pymongo.MongoClient(f"mongodb://{dbHost}/")
client = MongoClient("mongodb://172.16.1.12:27017/FoodFood")
db = client['FoodFood']
recipeDB = db['recipes']

def addRecipe(owner_id, title, description, is_public, servings, ingredients, steps, tags):
    try:
        recipeDB.insert_one({'owner_id': ObjectId(owner_id),
                             'title': title,
                             'description': description,
                             'is_public': is_public,
                             'servings': servings,
                             'ingredients': ingredients,
                             'steps': steps,
                             'tags': tags})
    except Exception as e:
        print(e)
        return 101

    return 0