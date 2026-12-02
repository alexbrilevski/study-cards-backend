import {Request, Response} from "express";
import bCrypt from "bcrypt";
import User, {toPublicUser} from "../models/user";
import {generateToken} from "../helpers/generateToken";
import {validCredentials} from "../helpers/validators";
import {badRequest} from "../../../shared/errors";
import {resCookie} from "../../../shared/cookies";

export const logIn = async (req: Request, res: Response) => {
    const {email, password} = validCredentials(req.body);
    const rememberMe = !!req.body.rememberMe;

    const user = await User.findOne({email}).exec();

    // The same message for both cases so the response does not reveal which emails are registered.
    if (!user || !(await bCrypt.compare(password, user.password))) throw badRequest("Incorrect email or password");

    const [token, tokenDeathTime] = generateToken(rememberMe);
    const loggedInUser = await User.findByIdAndUpdate(
        user._id,
        {token, tokenDeathTime, rememberMe},
        {returnDocument: "after"},
    ).exec();
    if (!loggedInUser) throw new Error("User was not updated");

    resCookie(res, loggedInUser).status(200).json(toPublicUser(loggedInUser));
};
