import {HydratedDocumentFromSchema, InferSchemaType, Schema, model} from "mongoose";

const userSchema = new Schema(
    {
        email: {type: String, required: true, unique: true},
        password: {type: String, required: true},
        rememberMe: {type: Boolean, required: true},
        isAdmin: {type: Boolean, required: true},

        name: {type: String, required: true},
        verified: {type: Boolean, required: true},
        avatar: {type: String},
        publicCardPacksCount: {type: Number, required: true},

        token: {type: String, index: true},
        tokenDeathTime: {type: Number},
        resetPasswordToken: {type: String, index: true},
        resetPasswordTokenDeathTime: {type: Number},

        isDeleted: {type: Boolean},
        deleteTime: {type: Number},

        isBlocked: {type: Boolean},
        blockTime: {type: Number},
        blockUserId: {type: String},
        blockReason: {type: String},
    },
    {timestamps: {createdAt: "created", updatedAt: "updated"} as const},
);

export type User = InferSchemaType<typeof userSchema>;
export type UserDocument = HydratedDocumentFromSchema<typeof userSchema>;

const PRIVATE_FIELDS = ["password", "resetPasswordToken", "resetPasswordTokenDeathTime"] as const;

// Returns a plain copy of the user without the password and the password reset token.
export const toPublicUser = (user: UserDocument | Record<string, unknown>) => {
    const plain: Record<string, unknown> = typeof user.toObject === "function"
        ? (user as UserDocument).toObject()
        : {...user};
    PRIVATE_FIELDS.forEach(field => delete plain[field]);
    return plain;
};

export default model("User", userSchema, "users");
