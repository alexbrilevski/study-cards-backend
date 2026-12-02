import {Request, Response} from "express";
import mongoose from "mongoose";
import User from "../models/user";
import CardsPack from "../../cards/models/cardsPack";
import {authUser} from "../helpers/authenticate";
import {badRequest, forbidden} from "../../../shared/errors";
import {asString} from "../../../shared/request";

// Admin only: blocks a user and all of their card packs.
export const block = async (req: Request, res: Response) => {
    const user = authUser(res);
    const id = asString(req.body.id);
    const blockReason = asString(req.body.blockReason);

    if (!user.isAdmin) throw forbidden("Only admins can block users");
    if (user.isBlocked) throw forbidden("You are blocked");
    if (!mongoose.Types.ObjectId.isValid(id)) throw badRequest("Invalid user id");
    if (user._id.equals(id)) throw badRequest("You can't block yourself");

    const userToBlock = await User.findById(id).exec();
    if (!userToBlock) throw badRequest("No user with id " + id);

    if (userToBlock.isBlocked) {
        res.status(200).json({warning: "User is already blocked"});
        return;
    }

    userToBlock.blockReason = blockReason;
    userToBlock.blockTime = Date.now();
    userToBlock.blockUserId = String(user._id);
    userToBlock.isBlocked = true;
    await userToBlock.save();

    const {modifiedCount} = await CardsPack.updateMany({user_id: userToBlock._id}, {isBlocked: true}).exec();

    res.status(200).json({user: "blocked", blockedCardPacksCount: modifiedCount});
};
