import os
import re
from helpers.db import db

recipeDB = db['recipes']
importedDB = db['imported_images']

UPLOAD_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', 'Frontend', 'uploads'))

LEVELS = ('easy', 'medium', 'hard')
MAX_TAGS = 20
MAX_TAG_LEN = 40
OWN_IMAGE = re.compile(r'/uploads/[0-9a-f]{32}\.webp')
DEFAULT_IMAGE = re.compile(r'/uploads/default/[A-Za-z0-9_-]+\.webp')


# --- level (leer = ok) -> ValueError
def checkLevel(level):
    if level and level not in LEVELS:
        raise ValueError('invalid level')
    return level


# --- tags: liste von kurzen strings ohne markup -> ValueError
def checkTags(tags):
    if not isinstance(tags, list) or len(tags) > MAX_TAGS:
        raise ValueError('invalid tags')
    out = []
    for tag in tags:
        if not isinstance(tag, str) or len(tag) > MAX_TAG_LEN or re.search(r'[<>]', tag):
            raise ValueError('invalid tag')
        if tag.strip():
            out.append(tag.strip())
    return out


# --- image_url: nur eigene uploads oder default-bilder, nie das bild aus einem fremden rezept -> ValueError
def checkImage(imageUrl, ownerOid):
    if not isinstance(imageUrl, str):
        raise ValueError('invalid image')
    if DEFAULT_IMAGE.fullmatch(imageUrl):
        return imageUrl
    if not OWN_IMAGE.fullmatch(imageUrl):
        raise ValueError('invalid image')
    if recipeDB.find_one({'image_url': imageUrl, 'owner_id': {'$ne': ownerOid}}, {'_id': 1}):
        raise ValueError('image belongs to someone else')
    return imageUrl


# --- importierte fotos (von fremden seiten) merken -> nur in privaten rezepten erlaubt
def markImported(imageUrl):
    importedDB.update_one({'_id': imageUrl}, {'$set': {'_id': imageUrl}}, upsert=True)

def isImported(imageUrl):
    return isinstance(imageUrl, str) and importedDB.find_one({'_id': imageUrl}) is not None


# --- bilddatei loeschen, erst NACH dem rezept: nur wenn kein anderes rezept sie noch benutzt
def deleteImage(imageUrl):
    if not isinstance(imageUrl, str) or not OWN_IMAGE.fullmatch(imageUrl):
        return
    if recipeDB.find_one({'image_url': imageUrl}, {'_id': 1}):
        return
    try:
        os.remove(os.path.join(UPLOAD_DIR, os.path.basename(imageUrl)))
        importedDB.delete_one({'_id': imageUrl})
    except FileNotFoundError:
        pass
    except OSError as e:
        print(e)
