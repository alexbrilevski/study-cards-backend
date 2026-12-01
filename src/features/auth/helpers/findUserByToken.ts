import {Request, Response} from "express";
import User, {IUser} from "../models/user";
import {tokenDeathTimeFor} from "./generateToken";
import {sendServerError} from "../../../shared/errors";
import {asString} from "../../../shared/request";

export const getRequestToken = (req: Request): string =>
    asString(req.cookies && req.cookies.token)
    || asString(req.body && req.body.token)
    || asString(req.query.token);

// Finds a user with a valid (non-expired) token and extends the token lifetime.
export const findUserBySessionToken = async (token: string): Promise<IUser | null> => {
    if (!token) return null;

    const user: IUser | null = await User.findOne({token}).exec();
    if (!user || !user.tokenDeathTime || user.tokenDeathTime < Date.now()) return null;

    return User.findByIdAndUpdate(
        user._id,
        {tokenDeathTime: tokenDeathTimeFor(user.rememberMe)},
        {returnDocument: "after"}
    ).exec();
};

export const findUserByToken = (
    f: (req: Request, res: Response, user: IUser) => Promise<void> | void,
    context: string,
) => async (req: Request, res: Response) => {
    try {
        const user = await findUserBySessionToken(getRequestToken(req));

        if (!user) res.status(401).json({error: "You are not authorized"});
        else await f(req, res, user.toObject() as IUser);
    } catch (e) {
        if (!res.headersSent) sendServerError(res, e, context + "/findUserByToken");
        else console.error(`[${context}]`, e);
    }
};
