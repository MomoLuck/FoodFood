db.createCollection("shopping_extras", {
    validationLevel: "strict",
    validationAction: "error",
    validator: {
        $jsonSchema: {
            bsonType: "object",
            required: ["user_id", "name", "checked", "created_at"],
            additionalProperties: true,
            properties: {
                _id:        { bsonType: "objectId" },
                user_id:    { bsonType: "objectId" },
                name:       { bsonType: "string", maxLength: 120 },
                checked:    { bsonType: "bool" },
                created_at: { bsonType: "date" }
            }
        }
    }
});
db.shopping_extras.createIndex({ user_id: 1, created_at: -1 });
