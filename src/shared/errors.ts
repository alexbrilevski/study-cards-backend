import {Response} from "express";
import {UserDocument} from "../features/auth/models/user";
import {IS_DEV} from "../config";
import {resCookie} from "./cookies";

export const errorMessage = (e: any): string =>
    IS_DEV && e && e.message ? e.message : "Internal server error";

// Sends a 500 response without the cookie, for requests that have no authenticated user.
export const sendServerError = (res: Response, e: any, context: string) => {
    console.error(`[${context}]`, e);
    res.status(500).json({error: errorMessage(e)});
};

export const status500 = (res: Response, e: any, user: UserDocument, context: string) => {
    console.error(`[${context}]`, e);
    resCookie(res, user).status(500).json({error: errorMessage(e)});
};

export const status400 = (res: Response, error: string, user: UserDocument, context: string) => {
    console.warn(`[${context}] 400: ${error}`);
    resCookie(res, user).status(400).json({error});
};

export const status403 = (res: Response, error: string, user: UserDocument, context: string) => {
    console.warn(`[${context}] 403: ${error}`);
    resCookie(res, user).status(403).json({error});
};
