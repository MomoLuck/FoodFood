from bson import ObjectId
from helpers.db import db
from helpers.recipe_checks import deleteImage

userDB         = db['users']
recipeDB       = db['recipes']
favouritesDB   = db['favourites']
calendarDB     = db['calendar']
shoppingDB     = db['shopping_lists']
shoppingExtras = db['shopping_extras']
sessionDB      = db['sessions']


# --- User löschen
def deleteUser(userId):
    try:
        uoid = ObjectId(userId)
    except Exception:
        return 103

    ownRecipes = list(recipeDB.find({'owner_id': uoid}, {'image_url': 1}))
    ownRecipeIds = [r['_id'] for r in ownRecipes]

    try:
        recipeDB.delete_many({'owner_id': uoid})
    except Exception as e:
        print(e)
        return 105
    for r in ownRecipes:
        deleteImage(r.get('image_url'))

    favouritesDB.delete_many({'userId': uoid})
    if ownRecipeIds:
        favouritesDB.delete_many({'recipeId': {'$in': ownRecipeIds}})

    calendarDB.delete_many({'user_id': uoid})
    shoppingDB.delete_many({'user_id': uoid})
    shoppingExtras.delete_many({'user_id': uoid})

    sessionDB.delete_many({'user_id': uoid})

    result = userDB.delete_one({'_id': uoid})
    if result.deleted_count == 0:
        return 102
    return 0
