db.createCollection("users", {
    validationLevel: "strict",
    validationAction: "error",
    validator: {
        $jsonSchema: {
            bsonType: "object",
            required: ["name", "username", "password_hash", "language", "created_at", "updated_at"],
            additionalProperties: true,
            properties: {
                name: {
                    bsonType: "string",
                    minLength: 3,
                    maxLength: 50
                },
                username: {
                    bsonType: "string",
                    minLength: 3,
                    maxLength: 20
                },
                password_hash: { bsonType: "string" },
                language: {
                    bsonType: "string",
                    enum: ["de", "en", "fr", "it", "es"]
                },
                created_at: { bsonType: "date" },
                updated_at: { bsonType: "date" }
            }
        }
    }
});
db.users.createIndex({ username: 1 }, { unique: true });

// --- preferences (alle optional, ueber additionalProperties: true erlaubt):
//       unitSystem    string  metric|imperial
//       aiProvider    string  openai|claude|gemini|grok
//       aiModel       string  model-id (provider-spezifisch, max 80 chars)
//       aiApiKey      string  unencrypted (dev), max 512 chars
