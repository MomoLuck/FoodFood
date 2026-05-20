db.createCollection("favourites", {
    validationLevel: "strict",
    validationAction: "error",
    validator: {
        $jsonSchema: {
            bsonType: "object",
            required: ["userId", "recipeId", "createdAt"],
            additionalProperties: false,
            properties: {
                _id:       { bsonType: "objectId" },
                userId:    { bsonType: "objectId" },
                recipeId:  { bsonType: "objectId" },
                createdAt: { bsonType: "date" }
            }
        }
    }
});
db.favourites.createIndex({ userId: 1, recipeId: 1 }, { unique: true });
db.favourites.createIndex({ recipeId: 1 });
db.favourites.createIndex({ userId: 1, createdAt: -1 });
db.favourites.createIndex({ createdAt: -1 });
