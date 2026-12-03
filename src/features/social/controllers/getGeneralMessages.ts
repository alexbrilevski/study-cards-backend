import {Request, Response} from "express";
import GeneralChatMessage from "../models/generalChatMessage";
import {authUser, tokenFields} from "../../auth/helpers/authenticate";
import {withTieBreaker} from "../../../shared/request";

const MESSAGES_LIMIT = 30;

// Returns the latest messages, newest first.
export const getGeneralMessages = async (req: Request, res: Response) => {
    const generalChatMessages = await GeneralChatMessage.find()
        .sort(withTieBreaker({created: -1}))
        .limit(MESSAGES_LIMIT)
        .lean()
        .exec();

    res.status(200).json({generalChatMessages, ...tokenFields(authUser(res))});
};
