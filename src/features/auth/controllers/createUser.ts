import {Request, Response} from "express";
import User, {IUser, toPublicUser} from "../models/user";
import bCrypt from "bcrypt";
import {validateAuth} from "../helpers/validators";
import {sendServerError} from "../../../shared/errors";

export const createUser = async (req: Request, res: Response) => {
    if (!validateAuth(req, res)) return;

    const {email, password} = req.body as {email: string, password: string};

    try {
        const oldUser: IUser | null = await User.findOne({email}).exec();

        if (oldUser) {
            res.status(400).json({error: "Email already exists", email});
            return;
        }

        const user: IUser = await User.create({
            email,
            password: await bCrypt.hash(password, 10),
            rememberMe: false,
            isAdmin: false,

            name: email,
            verified: false,
            publicCardPacksCount: 0,
        } as any);

        res.status(201).json({addedUser: toPublicUser(user)});
    } catch (e) {
        sendServerError(res, e, "createUser");
    }
};
