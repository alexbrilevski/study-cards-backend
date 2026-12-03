import {Request, Response} from "express";
import User from "../models/user";
import {authUser} from "../helpers/authenticate";
import {forbidden} from "../../../shared/errors";

// Admin only: lists all users (without secrets). Useful for development and moderation.
export const getUsersForDev = async (req: Request, res: Response) => {
    if (!authUser(res).isAdmin) throw forbidden("Only admins can list all users");

    const users = await User.find()
        .select("_id email rememberMe isAdmin name verified isBlocked created updated")
        .lean()
        .exec();

    res.status(200).json({users});
};
