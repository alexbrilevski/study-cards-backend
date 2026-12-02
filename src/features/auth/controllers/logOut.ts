import {Request, Response} from "express";
import User from "../models/user";
import {authUser} from "../helpers/authenticate";
import {cookieSettings} from "../../../shared/cookies";

export const logOut = async (req: Request, res: Response) => {
    // Invalidate the token on the server too, not only in the browser.
    await User.findByIdAndUpdate(authUser(res)._id, {$unset: {token: 1, tokenDeathTime: 1}}).exec();

    // Replace the refreshed cookie set by requireAuth with an expired one.
    res.removeHeader("Set-Cookie");
    res.cookie("token", "", {...cookieSettings, httpOnly: true, expires: new Date(0)})
        .status(200)
        .json({info: "Logged out"});
};
