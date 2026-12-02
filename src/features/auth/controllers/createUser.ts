import {Request, Response} from "express";
import bCrypt from "bcrypt";
import User, {toPublicUser} from "../models/user";
import {validCredentials} from "../helpers/validators";
import {badRequest} from "../../../shared/errors";

export const createUser = async (req: Request, res: Response) => {
    const {email, password} = validCredentials(req.body);

    if (await User.exists({email})) throw badRequest("Email already exists", {email});

    const user = await User.create({
        email,
        password: await bCrypt.hash(password, 10),
        rememberMe: false,
        isAdmin: false,

        name: email,
        verified: false,
        publicCardPacksCount: 0,
    });

    res.status(201).json({addedUser: toPublicUser(user)});
};
