import {Request, Response} from "express";
import {toPublicUser} from "../models/user";
import {authUser} from "../helpers/authenticate";

export const getMe = async (req: Request, res: Response) => {
    res.status(200).json(toPublicUser(authUser(res)));
};
