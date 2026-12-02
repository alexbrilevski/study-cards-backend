import {Request, Response} from "express";
import User, {UserDocument} from "../models/user";
import {cookieSettings} from "../../../shared/cookies";

export const logOut = async (req: Request, res: Response, user: UserDocument) => {
    // Invalidate the token on the server too, not only in the browser.
    await User.findByIdAndUpdate(user._id, {$unset: {token: 1, tokenDeathTime: 1}}).exec();

    res.cookie("token", "", {
        ...cookieSettings,
        httpOnly: true,
        expires: new Date(0),
    }).status(200).json({info: "Logged out"});
};
