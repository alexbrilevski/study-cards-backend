import {Request, Response} from "express";
import {UserDocument} from "../../auth/models/user";
import GeneralChatMessage from "../models/generalChatMessage";
import {status500} from "../../../shared/errors";
import {resCookie} from "../../../shared/cookies";

const MESSAGES_LIMIT = 30;

// Returns the latest messages, newest first.
export const getGeneralMessages = async (req: Request, res: Response, user: UserDocument) => {
    try {
        const generalChatMessages = await GeneralChatMessage.find()
            .sort({created: -1})
            .limit(MESSAGES_LIMIT)
            .lean()
            .exec();

        resCookie(res, user).status(200).json({
            generalChatMessages,
            token: user.token,
            tokenDeathTime: user.tokenDeathTime,
        });
    } catch (e) {
        status500(res, e, user, "getGeneralMessages");
    }
};
