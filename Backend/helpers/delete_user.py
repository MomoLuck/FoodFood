import os
from bson import ObjectId
from helpers.db import db

userDB         = db['users']
recipeDB       = db['recipes']
favouritesDB   = db['favourites']
calendarDB     = db['calendar']
shoppingDB     = db['shopping_lists']
shoppingExtras = db['shopping_extras']
sessionDB      = db['sessions']

UPLOAD_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', 'Frontend', 'uploads'))


def _deleteRecipeImage(image_url):
    if not image_url or not isinstance(image_url, str): return
    if not image_url.startswith('/uploads/') or image_url.startswith('/uploads/default/'): return
    path = os.path.abspath(os.path.join(UPLOAD_DIR, image_url[len('/uploads/'):]))
    if path.startswith(UPLOAD_DIR) and os.path.isfile(path):
        try: os.remove(path)
        except OSError as e: print(e)


# --- alles vom user wegputzen: recipes (+image files), favourites (eigene + auf eigene recipes),
#     calendar, shopping-lists, extras, sessions, user-doc
def deleteUser(userId):
    try:
        uoid = ObjectId(userId)
    except Exception:
        return 103

    # --- 1. image-files der eigenen recipes loeschen, dann recipes selbst
    ownRecipes = list(recipeDB.find({'owner_id': uoid}, {'image_url': 1}))
    for r in ownRecipes:
        _deleteRecipeImage(r.get('image_url'))
    ownRecipeIds = [r['_id'] for r in ownRecipes]

    try:
        recipeDB.delete_many({'owner_id': uoid})
    except Exception as e:
        print(e)
        return 105

    # --- 2. favourites: eigene UND fremde die auf meine recipes zeigten
    favouritesDB.delete_many({'userId': uoid})
    if ownRecipeIds:
        favouritesDB.delete_many({'recipeId': {'$in': ownRecipeIds}})

    # --- 3. calendar, shopping
    calendarDB.delete_many({'user_id': uoid})
    shoppingDB.delete_many({'user_id': uoid})
    shoppingExtras.delete_many({'user_id': uoid})

    # --- 4. sessions invalidieren
    sessionDB.delete_many({'user_id': uoid})

    # --- 5. user-doc selbst
    result = userDB.delete_one({'_id': uoid})
    if result.deleted_count == 0:
        return 102
    return 0
