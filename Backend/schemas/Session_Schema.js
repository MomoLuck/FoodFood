db.createCollection("sessions", {
    validationLevel: "strict",
    validationAction: "error",
    validator: {
        $jsonSchema: {
            bsonType: "object",
            required: ["token", "user_id", "created_at", "expires_at"],
            additionalProperties: true,
            properties: {
                token: {
                    bsonType: "string",
                    minLength: 32
                },
                user_id: {
                    bsonType: "objectId"
                },
                created_at: {
                    bsonType: "date"
                },
                expires_at: {
                    bsonType: "date"
                }
            }
        }
    }
});
db.sessions.createIndex({ token: 1 }, { unique: true });
db.sessions.createIndex({ expires_at: 1 }, { expireAfterSeconds: 0 });
