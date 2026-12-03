import {HydratedDocumentFromSchema, InferSchemaType, Schema, model} from "mongoose";

const cardSchema = new Schema(
    {
        cardsPack_id: {type: Schema.Types.ObjectId, required: true, index: true},
        user_id: {type: Schema.Types.ObjectId, required: true},

        question: {type: String, required: true},
        answer: {type: String, required: true},
        grade: {type: Number, required: true},
        shots: {type: Number, required: true},

        questionImg: {type: String},
        answerImg: {type: String},
        answerVideo: {type: String},
        questionVideo: {type: String},

        comments: {type: String},

        type: {type: String},
        rating: {type: Number, required: true},
        more_id: {type: Schema.Types.ObjectId},
    },
    {timestamps: {createdAt: "created", updatedAt: "updated"} as const},
);

export type Card = InferSchemaType<typeof cardSchema>;
export type CardDocument = HydratedDocumentFromSchema<typeof cardSchema>;

export default model("Card", cardSchema, "cards");
