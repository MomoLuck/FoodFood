from unittest import skip

from flask import Flask, request, jsonify
from helpers import signin, add_recipe, get_owner_recipes
import requests

app = Flask(__name__)

@app.route('/addrecipe', methods=['POST'])
def add_recipe():
    data = request.get_json()

    task = signin.signin(data['owner_id'], data['password'])
    if task == 0:
        task = add_recipe.addRecipe(data['owner_id'], data['title'], data['description'], data['is_public'],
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

@app.route('/getrecipes', methods=['POST'])
def get_recipes():
    data = request.get_json()

    task = signin.signin(data['owner_id'], data['password'])
    if task == 0:
        if data.get('id') is None:
            task = get_owner_recipes.getOwnerRecipes(data['owner_id'])
            if task['status'] == 0:
                return jsonify({'message': 'Recipes successfully retrieved!', 'payload': task['payload']}), 200
            else:
                if task == 101:
                    return jsonify({'message': 'Failure in get owner recipes!'}), 400
                elif task == 102:
                    return jsonify({'message': 'No Recipes where found!'}), 400
        else:
            # Add get recipes by id here
            pass
    else:
        if task == 101:
            return jsonify({'message': 'Wrong Password!'}), 400
        else:
            return jsonify({'message': f"Failure in Login: {task}"}), 400


if __name__ == '__main__':
    app.run(debug=True)