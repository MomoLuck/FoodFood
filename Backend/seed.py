from datetime import datetime, timezone
from helpers.db import db
import bcrypt

# --- Seed-Script

USERNAME = 'test'
PASSWORD = 'Testest1!'

# --- alten user + dessen rezepte + favouriten platt machen
oldUser = db.users.find_one({'username': USERNAME})
if oldUser:
    db.recipes.delete_many({'owner_id': oldUser['_id']})
    db.favourites.delete_many({'userId': oldUser['_id']})
    db.users.delete_many({'_id': oldUser['_id']})

now = datetime.now(timezone.utc)

uid = db.users.insert_one({
    'name': 'Test Test',
    'username': USERNAME,
    'password_hash': bcrypt.hashpw(PASSWORD.encode(), bcrypt.gensalt()).decode(),
    'language': 'de',
    'created_at': now,
    'updated_at': now
}).inserted_id

rid = db.recipes.insert_one({
    'owner_id': uid,
    'title': 'Spaghetti Aglio e Olio',
    'description': 'Klassiker mit Knoblauch, Öl und Chili.',
    'is_public': True,
    'servings': 2,
    'cookTime': 15,
    'level': 'easy',
    'favouriteCount': 0,
    'ingredients': [
        {'name': 'Spaghetti', 'amount': 200.0, 'unit': 'g', 'category': 'Nudeln'},
        {'name': 'Knoblauch', 'amount': 4.0, 'unit': 'Zehe', 'category': 'Gemüse'},
        {'name': 'Olivenöl', 'amount': 60.0, 'unit': 'ml', 'category': 'Öl'},
        {'name': 'Chiliflocken', 'amount': 1.0, 'unit': 'TL', 'category': 'Gewürz'},
        {'name': 'Petersilie', 'amount': 10.0, 'unit': 'g', 'category': 'Kräuter'}
    ],
    'steps': [
        {'title': 'Pasta', 'text': 'Spaghetti in Salzwasser al dente kochen.'},
        {'title': 'Knoblauch', 'text': 'Knoblauch in dünne Scheiben schneiden.'},
        {'title': 'Öl anziehen', 'text': 'Olivenöl mit Knoblauch und Chili sanft anziehen.'},
        {'title': 'Anrichten', 'text': 'Spaghetti abgießen, mit Öl mischen, Petersilie drüber.'}
    ],
    'tags': ['italienisch', 'schnell', 'vegetarisch'],
    'image_url': None,
    'created_at': now,
    'updated_at': now
}).inserted_id

print('user_id   ->', uid)
print('recipe_id ->', rid)
print('login     ->', USERNAME, '/', PASSWORD)
