db.createCollection("calendar", {
    validationLevel: "strict",
    validationAction: "error",
    validator: {
        $jsonSchema: {
            bsonType: "object",
            required: ["user_id", "date", "planned_recipes", "created_at", "updated_at"],
            additionalProperties: true,
            properties: {
                user_id: {
                    bsonType: "objectId"
                },
                date: {
                    bsonType: "date"
                },
                planned_recipes: {
                    bsonType: "array",
                    items: {
                        bsonType: "object",
                        required: ["recipe_id", "meal_type"],
                        properties: {
                            recipe_id: {
                                bsonType: "objectId"
                            },
                            meal_type: {
                                bsonType: "string",
                                enum: ["breakfast", "lunch", "dinner", "other"]
                            }
                        }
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
db.calendar.createIndex({ user_id: 1, date: 1 }, { unique: true });
