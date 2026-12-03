import {NextFunction, Request, Response} from "express";
import mongoose from "mongoose";
import {IS_DEV} from "../config";

// An error with an HTTP status, sent to the client as {error: message, ...details}.
export class HttpError extends Error {
    constructor(
        readonly status: number,
        message: string,
        readonly details?: Record<string, unknown>,
    ) {
        super(message);
    }
}

export const badRequest = (message: string, details?: Record<string, unknown>) => new HttpError(400, message, details);
export const unauthorized = (message: string) => new HttpError(401, message);
export const forbidden = (message: string) => new HttpError(403, message);
export const notFound = (message: string, details?: Record<string, unknown>) => new HttpError(404, message, details);

// Errors from express.json() and express.urlencoded() (invalid JSON, body too large) carry a client status.
type BodyParserError = Error & {status: number, expose: boolean};
const isBodyParserError = (err: unknown): err is BodyParserError =>
    err instanceof Error && typeof (err as BodyParserError).status === "number" && (err as BodyParserError).expose;

// The last middleware: sends every error as JSON. Details of unexpected errors are only shown in development.
export const errorHandler = (err: unknown, req: Request, res: Response, next: NextFunction) => {
    if (res.headersSent) return next(err);

    const path = req.originalUrl.split("?")[0];

    if (err instanceof HttpError) {
        if (err.status !== 401) console.warn(`${req.method} ${path} ${err.status}: ${err.message}`);
        res.status(err.status).json({error: err.message, ...err.details});
    } else if (err instanceof mongoose.Error.CastError) {
        // A request value that can't be converted to the field's type, such as an id that is not an ObjectId.
        const error = `Invalid ${err.path}`;
        console.warn(`${req.method} ${path} 400: ${error}`);
        res.status(400).json({error});
    } else if (isBodyParserError(err)) {
        res.status(err.status).json({error: err.message});
    } else {
        console.error(`${req.method} ${path} failed:`, err);
        const message = IS_DEV && err instanceof Error ? err.message : "Internal server error";
        res.status(500).json({error: message});
    }
};
