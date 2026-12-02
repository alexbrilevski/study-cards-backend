import {Request, Response} from "express";
import {UserDocument, toPublicUser} from "../models/user";
import {resCookie} from "../../../shared/cookies";

export const getMe = async (req: Request, res: Response, user: UserDocument) => {
    resCookie(res, user).status(200).json(toPublicUser(user));
};
