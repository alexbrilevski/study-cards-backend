import {NextFunction, Request, Response} from "express";
import User, {UserDocument} from "../models/user";
import {REMEMBER_ME_TOKEN_TTL, TOKEN_TTL} from "./generateToken";
import {unauthorized} from "../../../shared/errors";
import {resCookie} from "../../../shared/cookies";
import {asString} from "../../../shared/request";

declare global {
    namespace Express {
        interface Locals {
            // Set by requireAuth.
            user?: UserDocument;
        }
    }
}

export const getRequestToken = (req: Request): string =>
    asString(req.cookies && req.cookies.token)
    || asString(req.body && req.body.token)
    || asString(req.query.token);

// Finds the user with this token if it has not expired, and extends the token lifetime, in one query.
export const findUserBySessionToken = async (token: string): Promise<UserDocument | null> => {
    if (!token) return null;

    const now = Date.now();
    return User.findOneAndUpdate(
        {token, tokenDeathTime: {$gte: now}},
        [{$set: {tokenDeathTime: {$add: [now, {$cond: ["$rememberMe", REMEMBER_ME_TOKEN_TTL, TOKEN_TTL]}]}}}],
        {returnDocument: "after", updatePipeline: true},
    ).exec();
};

// Rejects requests without a valid session. Stores the user in res.locals.user and refreshes the token cookie.
export const requireAuth = async (req: Request, res: Response, next: NextFunction) => {
    const user = await findUserBySessionToken(getRequestToken(req));
    if (!user) throw unauthorized("You are not authorized");

    res.locals.user = user;
    resCookie(res, user);
    next();
};

// The authenticated user of the request. Only for handlers behind requireAuth.
export const authUser = (res: Response): UserDocument => {
    if (!res.locals.user) throw new Error("authUser() used on a route without requireAuth");
    return res.locals.user;
};

// Token fields added to most authenticated responses.
export const tokenFields = (user: UserDocument) => ({token: user.token, tokenDeathTime: user.tokenDeathTime});
