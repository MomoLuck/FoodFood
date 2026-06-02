from pymongo import MongoClient
import os

MONGO_URI = os.getenv('FF_MONGO_URI', 'mongodb://localhost:27017/FoodFood')

client = MongoClient(MONGO_URI, tz_aware=True)
db = client['FoodFood']
