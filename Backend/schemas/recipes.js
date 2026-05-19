db.createCollection("recipes", {
    validationLevel : "strict",
    validationAction : "error",
    validator: {
        $jsonSchema: {
            bsonType: "object",
            required: ["owner_id", "title", "ingredients", "servings", "cookTime", "created_at", "updated_at"],
            additionalProperties: true,
            properties: {
                owner_id: {
                    bsonType: "objectId",
                    },
                title: {
                    bsonType: "string",
                    },
                description: {
                    bsonType: "string"
                    },
                is_public: {
                    bsonType: "bool"
                    },
                servings: {
                    bsonType: "int",
                    minimum: 1,
                    },
                cookTime: {
                    bsonType: "int",
                    minimum: 1,
                    },
                favouriteCount: {
                    bsonType: "int",
                    minimum: 0,
                    },
                ingredients: {
                    bsonType: "array",
                    minItems: 1,
                    items: {
                        bsonType: "object",
                        required: ["name", "amount", "unit", "category"],
                        properties: {
                            name: { bsonType: "string" },
                            amount: { bsonType: "double" },
                            unit: { bsonType: "string" },
                            category : { bsonType : "string"},
                            group: { bsonType: "string" }
                            }
                        }
                    },
                steps: {
                    bsonType: "array",
                    items: {
                        bsonType: "object",
                        required: ["title", "text"],
                        properties: {
                            title: { bsonType: "string", minLength: 1 },
                            text:  { bsonType: "string", minLength: 1 }
                            }
                        }
                    },
                tags: {
                    bsonType: "array",
                    items: { bsonType: "string" }
                    },
                level: {
                    enum: ["easy", "medium", "hard"]
                    },
                nutrients: {
                    bsonType: "object",
                    properties: {
                        calories: { bsonType: "int" },
                        protein: { bsonType: "double" },
                        fat: { bsonType: "double" },
                        carbs: { bsonType: "double" }
                        }
                    },
                created_at: {
                    bsonType: "date"
                    },
                updated_at: {
                    bsonType: "date"
                    }
                }
            }
        }
});
db.recipes.createIndex({ owner_id: 1 });
db.recipes.createIndex({ is_public: 1, _id: -1 });
db.recipes.createIndex({ owner_id: 1, created_at: -1 });
