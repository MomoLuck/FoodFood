import os

# --- DB-Config (zentral)
# Eine der zwei Zeilen aktiv lassen, andere auskommentieren — je nach Maschine
# Env-Variable FF_MONGO_URI überschreibt das hier (für Production/CI)

MONGO_URI = "mongodb://localhost:27017/FoodFood"
# MONGO_URI = "mongodb://172.16.1.12:27017/FoodFood"

MONGO_URI = os.getenv('FF_MONGO_URI', MONGO_URI)
