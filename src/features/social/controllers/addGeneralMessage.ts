import {Request, Response} from "express";
import {UserDocument} from "../../auth/models/user";
import GeneralChatMessage from "../models/generalChatMessage";
import {status400, status500} from "../../../shared/errors";
import {resCookie} from "../../../shared/cookies";
import {asString} from "../../../shared/request";

export const MAX_MESSAGE_LENGTH = 1000;

export const addGeneralMessage = async (req: Request, res: Response, user: UserDocument) => {
    const message = asString(req.body.message).trim();

    if (!message) return status400(res, "No message in the request body", user, "addGeneralMessage");
    if (message.length > MAX_MESSAGE_LENGTH)
        return status400(res, `Message is longer than ${MAX_MESSAGE_LENGTH} characters`, user, "addGeneralMessage");

    try {
        const newGeneralChatMessage = await GeneralChatMessage.create({
            user_id: user._id,
            user_name: user.name,
            isAdmin: user.isAdmin,
            avatar: user.avatar || "",
            message,
            created: new Date(),
            updated: new Date(),
        });

        resCookie(res, user).status(201).json({
            newGeneralChatMessage,
            success: true,
            token: user.token,
            tokenDeathTime: user.tokenDeathTime,
        });
    } catch (e) {
        status500(res, e, user, "addGeneralMessage");
    }
};
