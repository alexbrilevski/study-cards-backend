import {Request, Response} from "express";
import User, {UserDocument} from "../models/user";
import {status403, status500} from "../../../shared/errors";
import {resCookie} from "../../../shared/cookies";

// Admin only: lists all users (without secrets). Useful for development and moderation.
export const getUsersForDev = async (req: Request, res: Response, user: UserDocument) => {
    if (!user.isAdmin) return status403(res, "Only admins can list all users", user, "getUsersForDev");

    try {
        const users = await User.find()
            .select("_id email rememberMe isAdmin name verified isBlocked created updated")
            .lean()
            .exec();

        resCookie(res, user).status(200).json({users});
    } catch (e) {
        status500(res, e, user, "getUsersForDev");
    }
};
