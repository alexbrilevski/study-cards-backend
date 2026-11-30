import {Response} from "express";
import {IS_DEV} from "../config";
import {IUser} from "../features/auth/models/user";

export const cookieSettings = IS_DEV ? {} : {sameSite: "none" as const, secure: true};

export const resCookie = (res: Response, user: IUser) => {
    return res.cookie("token", user.token, {
        ...cookieSettings,
        httpOnly: true,
        expires: new Date(user.tokenDeathTime || 0),
    });
};
