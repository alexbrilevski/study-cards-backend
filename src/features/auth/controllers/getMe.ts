import {Request, Response} from "express";
import {IUser, toPublicUser} from "../models/user";
import {resCookie} from "../../../shared/cookies";

export const getMe = async (req: Request, res: Response, user: IUser) => {
    resCookie(res, user).status(200).json(toPublicUser(user));
};
