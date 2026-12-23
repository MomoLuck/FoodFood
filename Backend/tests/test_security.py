# --- laeuft ohne mongo: cd Backend && pip install mongomock && python3 -m unittest discover tests
import os
import sys
import tempfile
import unittest
from unittest import mock

import mongomock
from cryptography.fernet import Fernet

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
with mock.patch('pymongo.MongoClient', mongomock.MongoClient):
    from helpers import delete_recipe, delete_user, key_crypto, recipe_checks
    from helpers.db import db
    import api

IMG = '/uploads/' + 'a' * 32 + '.webp'
XSS = '<img src=x onerror=alert(1)>'


class SecurityTest(unittest.TestCase):
    def setUp(self):
        for name in db.list_collection_names():
            db[name].delete_many({})
        api.limiter.enabled = False
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.dir = tmp.name
        patcher = mock.patch.object(recipe_checks, 'UPLOAD_DIR', self.dir)
        patcher.start()
        self.addCleanup(patcher.stop)
        self.file = os.path.join(self.dir, 'a' * 32 + '.webp')
        open(self.file, 'w').close()
        self.victim, self.attacker = self.login('victim'), self.login('attacker')

    def login(self, name):
        c = api.app.test_client()
        r = c.post('/auth/register', json={'name': name, 'username': name, 'password': 'Passwort1!'}, base_url='https://x')
        self.assertEqual(r.status_code, 200)
        c.uid = r.get_json()['user']['_id']
        return c

    def post(self, c, path, body):
        return c.post(path, json=body, base_url='https://x')

    def add(self, c, **extra):
        body = {'title': 'T', 'description': '', 'is_public': True, 'servings': 2, 'cookTime': 5, 'tags': ['schnell'], 'level': 'easy',
                'ingredients': [{'name': 'Salz', 'amount': 1, 'unit': 'g'}], 'steps': ['Kochen.'], 'image_url': IMG, **extra}
        return self.post(c, '/recipes/addrecipe', body)

    def test_foreign_image_is_rejected_and_survives(self):
        rid = self.add(self.victim).get_json()['id']
        self.assertEqual(self.add(self.attacker).status_code, 400)
        own = self.add(self.attacker, image_url='/uploads/default/x.webp').get_json()['id']
        self.assertEqual(self.post(self.attacker, '/recipes/editrecipe', {'recipeId': own, 'image_url': IMG}).status_code, 400)
        # --- auch wenn der fremde pfad schon in der db steht
        db.recipes.update_one({'title': 'T', 'image_url': '/uploads/default/x.webp'}, {'$set': {'image_url': IMG}})
        self.assertEqual(delete_recipe.deleteRecipe(self.attacker.uid, own), 0)
        self.assertTrue(os.path.exists(self.file))
        self.assertEqual(delete_recipe.deleteRecipe(self.victim.uid, rid), 0)
        self.assertFalse(os.path.exists(self.file))

    def test_user_delete_removes_only_own_images(self):
        self.add(self.victim)
        self.assertEqual(delete_user.deleteUser(self.attacker.uid), 0)
        self.assertTrue(os.path.exists(self.file))
        self.assertEqual(delete_user.deleteUser(self.victim.uid), 0)
        self.assertFalse(os.path.exists(self.file))

    def test_image_paths(self):
        for bad in ('/uploads/./default/x.webp', '/uploads/../js/x.webp', 'https://evil.example/x.webp', 5):
            with self.subTest(bad=bad):
                self.assertEqual(self.add(self.attacker, image_url=bad).status_code, 400)

    def test_tags_and_level(self):
        for bad in ({'tags': [XSS]}, {'tags': 'x'}, {'tags': [1]}, {'tags': ['x' * 41]}, {'level': XSS}, {'level': ['easy']}):
            with self.subTest(bad=bad):
                self.assertEqual(self.add(self.attacker, **bad).status_code, 400)
        self.assertEqual(self.add(self.attacker, level=None, tags=['süß & sauer']).status_code, 200)

    def test_private_recipe_not_readable_via_shopping(self):
        rid = self.add(self.victim, is_public=False).get_json()['id']
        body = {'recipeId': rid, 'servings': 2}
        self.assertEqual(self.post(self.attacker, '/shopping/generaterecipe', body).status_code, 404)
        self.assertEqual(self.post(self.victim, '/shopping/generaterecipe', body).status_code, 200)

    def test_imported_photo_only_private(self):
        recipe_checks.markImported(IMG)
        self.assertEqual(self.add(self.victim).status_code, 409)
        rid = self.add(self.victim, is_public=False).get_json()['id']
        edit = lambda **c: self.post(self.victim, '/recipes/editrecipe', {'recipeId': rid, **c}).status_code
        self.assertEqual(edit(is_public=True), 409)
        self.assertEqual(edit(title='neu'), 200)
        self.assertEqual(edit(is_public=True, image_url='/uploads/default/x.webp'), 200)
        self.assertEqual(edit(image_url=IMG), 409)

    def test_api_key_is_encrypted(self):
        path = os.path.join(self.dir, 'k')
        with mock.patch.object(key_crypto, 'KEY_FILE', path):
            save = lambda: self.post(self.victim, '/users/updateprofile', {'aiApiKey': 'sk-test', 'aiProvider': 'claude'}).status_code
            self.assertEqual(save(), 500)
            with open(path, 'wb') as f:
                f.write(Fernet.generate_key())
            self.assertEqual(save(), 200)
            stored = db.users.find_one({'username': 'victim'})['aiApiKey']
            self.assertNotIn('sk-test', stored)
            for value in (stored, 'sk-test'):
                db.users.update_one({'username': 'victim'}, {'$set': {'aiApiKey': value}})
                with mock.patch.object(api.ai_import, 'importFromUrl', return_value=(0, {})) as m:
                    self.assertEqual(self.post(self.victim, '/ai/importurl', {'url': 'https://x.example'}).status_code, 200)
                self.assertEqual(m.call_args[0][1], 'sk-test')

    def test_remember_me(self):
        for remember, persistent in ((True, True), (False, False)):
            r = self.post(self.victim, '/auth/login', {'username': 'victim', 'password': 'Passwort1!', 'remember': remember})
            self.assertEqual('Max-Age' in r.headers['Set-Cookie'], persistent)


if __name__ == '__main__':
    unittest.main()
