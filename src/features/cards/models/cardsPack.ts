import {HydratedDocumentFromSchema, InferSchemaType, Schema, model} from "mongoose";

const cardsPackSchema = new Schema(
    {
        user_id: {type: Schema.Types.ObjectId, required: true},
        user_name: {type: String, required: true},
        name: {type: String, required: true},
        private: {type: Boolean, required: true},

        path: {type: String, required: true},
        grade: {type: Number, required: true},
        shots: {type: Number, required: true},
        cardsCount: {type: Number, required: true}, // kept in sync when cards are added or deleted
        deckCover: {type: String},

        type: {type: String, required: true},
        rating: {type: Number, required: true},
        more_id: {type: Schema.Types.ObjectId},

        isDeleted: {type: Boolean},
        isBlocked: {type: Boolean},
    },
    {timestamps: {createdAt: "created", updatedAt: "updated"} as const},
);

// A user's packs, and the count of their public packs.
cardsPackSchema.index({user_id: 1, private: 1});
// The default pack list order (newest first, then by _id for equal times).
cardsPackSchema.index({updated: -1, _id: -1});

export type CardsPack = InferSchemaType<typeof cardsPackSchema>;
export type CardsPackDocument = HydratedDocumentFromSchema<typeof cardsPackSchema>;

export default model("CardsPack", cardsPackSchema, "packs");
