from pymongo import MongoClient
import os

# --- DB-adresse aus env FF_MONGO_URI, sonst lokaler default (docker-mongo auf 27017)
MONGO_URI = os.getenv('FF_MONGO_URI', 'mongodb://localhost:27017/FoodFood')

client = MongoClient(MONGO_URI, tz_aware=True)
db = client['FoodFood']
