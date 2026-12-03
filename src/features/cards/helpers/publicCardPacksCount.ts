import mongoose from "mongoose";
import User from "../../auth/models/user";
import CardsPack from "../models/cardsPack";
import {badRequest} from "../../../shared/errors";

// Recounts the user's public packs. Call it after a pack is created, deleted, or made private or public.
export const updatePublicCardPacksCount = async (userId: mongoose.Types.ObjectId) => {
    const publicCardPacksCount = await CardsPack.countDocuments({user_id: userId, private: false}).exec();
    const {matchedCount} = await User.updateOne({_id: userId}, {publicCardPacksCount}).exec();
    if (!matchedCount) throw badRequest("Not updated");
};
