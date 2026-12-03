import {Request, Response} from "express";
import GeneralChatMessage from "../models/generalChatMessage";
import {authUser, tokenFields} from "../../auth/helpers/authenticate";
import {badRequest} from "../../../shared/errors";
import {asString} from "../../../shared/request";

export const MAX_MESSAGE_LENGTH = 1000;

export const addGeneralMessage = async (req: Request, res: Response) => {
    const user = authUser(res);
    const message = asString(req.body.message).trim();

    if (!message) throw badRequest("No message in the request body");
    if (message.length > MAX_MESSAGE_LENGTH) throw badRequest(`Message is longer than ${MAX_MESSAGE_LENGTH} characters`);

    const newGeneralChatMessage = await GeneralChatMessage.create({
        user_id: user._id,
        user_name: user.name,
        isAdmin: user.isAdmin,
        avatar: user.avatar || "",
        message,
    });

    res.status(201).json({newGeneralChatMessage, success: true, ...tokenFields(user)});
};
