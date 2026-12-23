import os
from cryptography.fernet import Fernet, InvalidToken

KEY_FILE = os.getenv('FF_KEY_FILE', '/etc/foodfood/api-key.secret')
PREFIX = 'enc:'


def _fernet():
    with open(KEY_FILE, 'rb') as f:
        return Fernet(f.read().strip())


def isEncrypted(value):
    return isinstance(value, str) and value.startswith(PREFIX)


# --- leer bleibt leer (= key entfernt)
def encryptKey(value):
    if not value:
        return ''
    return PREFIX + _fernet().encrypt(value.encode()).decode()


# --- alte klartext-werte gehen durch, unlesbare gelten als nicht gesetzt
def decryptKey(value):
    if not isEncrypted(value):
        return value
    try:
        return _fernet().decrypt(value[len(PREFIX):].encode()).decode()
    except (InvalidToken, OSError, ValueError) as e:
        print(f'api-key decrypt failed: {type(e).__name__}')
        return None
