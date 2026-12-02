import {Request, Response} from "express";
import User, {UserDocument} from "../models/user";
import bCrypt from "bcrypt";
import {generateToken} from "../helpers/generateToken";
import {validateAuth} from "../helpers/validators";
import {sendServerError} from "../../../shared/errors";
import {getMe} from "./getMe";

export const logIn = async (req: Request, res: Response) => {
    if (!validateAuth(req, res)) return;

    const {email, password} = req.body as {email: string, password: string};
    const rememberMe = !!req.body.rememberMe;

    try {
        const user: UserDocument | null = await User.findOne({email}).exec();

        // The same message for both cases so the response does not reveal which emails are registered.
        if (!user || !(await bCrypt.compare(password, user.password))) {
            res.status(400).json({error: "Incorrect email or password"});
            return;
        }

        const [token, tokenDeathTime] = generateToken(rememberMe);
        const loggedInUser: UserDocument | null = await User.findByIdAndUpdate(
            user._id,
            {token, tokenDeathTime, rememberMe},
            {returnDocument: "after"}
        ).exec();

        if (!loggedInUser) sendServerError(res, new Error("User was not updated"), "logIn");
        else await getMe(req, res, loggedInUser);
    } catch (e) {
        sendServerError(res, e, "logIn");
    }
};
