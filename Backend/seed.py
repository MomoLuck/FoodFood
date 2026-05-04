from pymongo import MongoClient
from datetime import datetime
import bcrypt

# --- Seed-Script (Test-Daten)
# Legt einen Test-User + ein Test-Rezept an
# Wirft alte Test-Daten mit gleichem Username vorher raus
# Nutze: python3 seed.py
# Login danach: username=moritz, password=Passwort1!

client = MongoClient("mongodb://localhost:27017/FoodFood")
db = client['FoodFood']

USERNAME = 'moritz'
PASSWORD = 'Passwort1!'

db.users.delete_many({'username': USERNAME})

now = datetime.utcnow()

uid = db.users.insert_one({
    'name': 'Moritz Böhmwalder',
    'username': USERNAME,
    'password_hash': bcrypt.hashpw(PASSWORD.encode(), bcrypt.gensalt()).decode(),
    'favourites': [],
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
    'ingredients': [
        {'name': 'Spaghetti', 'amount': 200.0, 'unit': 'g', 'category': 'Nudeln'},
        {'name': 'Knoblauch', 'amount': 4.0, 'unit': 'Zehe', 'category': 'Gemüse'},
        {'name': 'Olivenöl', 'amount': 60.0, 'unit': 'ml', 'category': 'Öl'},
        {'name': 'Chiliflocken', 'amount': 1.0, 'unit': 'TL', 'category': 'Gewürz'},
        {'name': 'Petersilie', 'amount': 10.0, 'unit': 'g', 'category': 'Kräuter'}
    ],
    'steps': [
        'Spaghetti in Salzwasser al dente kochen.',
        'Knoblauch in dünne Scheiben schneiden.',
        'Olivenöl mit Knoblauch und Chili sanft anziehen.',
        'Spaghetti abgießen, mit Öl mischen, Petersilie drüber.'
    ],
    'tags': ['italienisch', 'schnell', 'vegetarisch'],
    'image_url': None,
    'created_at': now,
    'updated_at': now
}).inserted_id

print('user_id   ->', uid)
print('recipe_id ->', rid)
print('login     ->', USERNAME, '/', PASSWORD)
