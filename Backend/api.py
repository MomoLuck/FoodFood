from flask import Flask, request, jsonify
from helpers import signin
from helpers import addrecipe
import requests

app = Flask(__name__)

@app.route('/addrecipe', methods=['POST'])
def add_recipe():
    data = request.get_json()

    task = signin.signin(data['owner_id'], data['password'])
    if task == 0:
        task = addrecipe.addRecipe(data['owner_id'], data['title'], data['description'], data['is_public'],
                            data['servings'], data['ingredients'], data['steps'], data['tags'])
        if task == 0:
            return jsonify({'message': 'Recipe successfully added!'}), 200
        else:
            return jsonify({'message': f"Failure in AddRecipe: {task}"}), 400
    else:
        if task == 101:
            return jsonify({'message': 'Wrong Password!'}), 400
        else:
            return jsonify({'message': f"Failure in Login: {task}"}), 400

if __name__ == '__main__':
    app.run(debug=True)