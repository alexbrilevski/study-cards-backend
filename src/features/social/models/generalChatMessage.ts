import {HydratedDocumentFromSchema, InferSchemaType, Schema, model} from "mongoose";

const generalChatMessageSchema = new Schema(
    {
        user_id: {type: Schema.Types.ObjectId, required: true},
        isAdmin: {type: Boolean, required: true},
        user_name: {type: String, required: true},
        avatar: {type: String},

        message: {type: String, required: true},
    },
    {timestamps: {createdAt: "created", updatedAt: "updated"} as const},
);

export type GeneralChatMessage = InferSchemaType<typeof generalChatMessageSchema>;
export type GeneralChatMessageDocument = HydratedDocumentFromSchema<typeof generalChatMessageSchema>;

export default model("GeneralChatMessage", generalChatMessageSchema, "chat_messages");
