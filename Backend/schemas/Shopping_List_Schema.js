db.createCollection("shopping_lists", {
    validationLevel: "strict",
    validationAction: "error",
    validator: {
        $jsonSchema: {
            bsonType: "object",
            required: ["user_id","servings" ,"recipe_id", "items", "created_at", "updated_at"],
            additionalProperties: true,
            properties: {
                user_id: {
                    bsonType: "objectId"
                },
                recipe_id: {
                    bsonType: "objectId"
                },
                servings: {
                    bsonType: "int",
                    minimum: 1
                },
                created_at: {
                    bsonType: "date"
                },
                updated_at: {
                    bsonType: "date"
                },
                items: {
                    bsonType: "array",
                    minItems: 1,
                    items: {
                        bsonType: "object",
                        required: ["name", "amount", "unit","category" ,"checked"],
                        properties: {
                            name: { bsonType: "string" },
                            amount: { bsonType: "double" },
                            unit: { bsonType: "string" },
                            category: { bsonType: "string" },
                            checked: { bsonType: "bool" }
                        }
                    }
                }
            }
        }
    }
});
db.shopping_lists.createIndex({ user_id: 1, created_at: -1 });
