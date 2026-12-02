import {Request, Response} from "express";
import mongoose from "mongoose";
import User, {UserDocument} from "../models/user";
import CardsPack from "../../cards/models/cardsPack";
import {status400, status403, status500} from "../../../shared/errors";
import {resCookie} from "../../../shared/cookies";
import {asString} from "../../../shared/request";

// Admin only: blocks a user and all of their card packs.
export const block = async (req: Request, res: Response, user: UserDocument) => {
    const id = asString(req.body.id);
    const blockReason = asString(req.body.blockReason);

    if (!user.isAdmin) return status403(res, "Only admins can block users", user, "block");
    if (user.isBlocked) return status403(res, "You are blocked", user, "block");
    if (!mongoose.Types.ObjectId.isValid(id)) return status400(res, "Invalid user id", user, "block");
    if (user._id.equals(id)) return status400(res, "You can't block yourself", user, "block");

    try {
        const userToBlock = await User.findById(id).exec();

        if (!userToBlock) return status400(res, "No user with id " + id, user, "block");
        if (userToBlock.isBlocked) {
            resCookie(res, user).status(200).json({warning: "User is already blocked"});
            return;
        }

        userToBlock.blockReason = blockReason;
        userToBlock.blockTime = Date.now();
        userToBlock.blockUserId = String(user._id);
        userToBlock.isBlocked = true;
        await userToBlock.save();

        const {modifiedCount} = await CardsPack.updateMany({user_id: userToBlock._id}, {isBlocked: true}).exec();

        resCookie(res, user).status(200).json({user: "blocked", blockedCardPacksCount: modifiedCount});
    } catch (e) {
        status500(res, e, user, "block");
    }
};
