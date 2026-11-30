import mongoose, {Schema, Document} from "mongoose";

export interface IUser extends Document {
    _id: mongoose.Types.ObjectId;
    email: string;
    password: string;
    rememberMe: boolean;
    isAdmin: boolean;

    name: string;
    verified: boolean;
    avatar?: string;
    publicCardPacksCount: number;

    token?: string;
    tokenDeathTime?: number;
    resetPasswordToken?: string;
    resetPasswordTokenDeathTime?: number;

    isDeleted?: boolean
    deleteTime?: number

    isBlocked?: boolean
    blockTime?: number
    blockUserId?: string
    blockReason?: string

    created: Date;
    updated: Date;
}

const UserSchema: Schema = new Schema(
    {
        email: {
            type: String,
            required: true,
            unique: true
        },
        password: {
            type: String,
            required: true
        },
        rememberMe: {
            type: Boolean,
            required: true
        },
        isAdmin: {
            type: Boolean,
            required: true
        },
        name: {
            type: String,
            required: true
        },
        verified: {
            type: Boolean,
            required: true
        },
        avatar: {
            type: String,
        },
        publicCardPacksCount: {
            type: Number,
            required: true
        },

        token: {
            type: String,
            index: true,
        },
        tokenDeathTime: {
            type: Number,
        },
        resetPasswordToken: {
            type: String,
            index: true,
        },
        resetPasswordTokenDeathTime: {
            type: Number,
        },
        isDeleted: {
            type: Boolean,
        },
        deleteTime: {
            type: Number,
        },
        isBlocked: {
            type: Boolean,
        },
        blockTime: {
            type: Number,
        },
        blockUserId: {
            type: String,
        },
        blockReason: {
            type: String,
        },

    },
    {
        timestamps: {
            createdAt: "created",
            updatedAt: "updated",
        },
    }
);

const PRIVATE_FIELDS = ["password", "resetPasswordToken", "resetPasswordTokenDeathTime"] as const;

// Returns a plain copy of the user without the password and the password reset token.
export const toPublicUser = (user: IUser | Record<string, any>) => {
    const plain: Record<string, any> = typeof (user as IUser).toObject === "function"
        ? (user as IUser).toObject()
        : {...user};
    PRIVATE_FIELDS.forEach(field => delete plain[field]);
    return plain;
};

export default mongoose.model<IUser>("User", UserSchema, "users");
