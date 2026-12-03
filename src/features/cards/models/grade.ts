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

// One grade per user and card. Also used to look up the user's grades when listing cards.
gradeSchema.index({card_id: 1, user_id: 1}, {unique: true});
// Deleting a pack deletes its grades.
gradeSchema.index({cardsPack_id: 1});

export type Grade = InferSchemaType<typeof gradeSchema>;
export type GradeDocument = HydratedDocumentFromSchema<typeof gradeSchema>;

export default model("Grade", gradeSchema, "grades");
