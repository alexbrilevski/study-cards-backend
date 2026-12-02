import {HydratedDocumentFromSchema, InferSchemaType, Schema, model} from "mongoose";

// A user's grade of a card: the average of all their answers (grade) and the number of answers (shots).
const gradeSchema = new Schema(
    {
        card_id: {type: Schema.Types.ObjectId, required: true},
        user_id: {type: Schema.Types.ObjectId, required: true},
        cardsPack_id: {type: Schema.Types.ObjectId, required: true},

        grade: {type: Number, required: true},
        shots: {type: Number, required: true},

        more_id: {type: Schema.Types.ObjectId},
    },
    {timestamps: {createdAt: "created", updatedAt: "updated"} as const},
);

export type Grade = InferSchemaType<typeof gradeSchema>;
export type GradeDocument = HydratedDocumentFromSchema<typeof gradeSchema>;

export default model("Grade", gradeSchema, "grades");
