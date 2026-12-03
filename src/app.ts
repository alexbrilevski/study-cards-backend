import express, {Express, NextFunction, Request, Response} from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import {CORS_ORIGINS} from "./config";

const LOCALHOST_ORIGIN = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;

export const isAllowedOrigin = (origin: string | undefined): boolean => {
    if (!origin) return true; // same-origin requests and non-browser clients
    return CORS_ORIGINS.length ? CORS_ORIGINS.includes(origin) : LOCALHOST_ORIGIN.test(origin);
};

export const appUse = (app: Express) => {
    app.use(cors({
        credentials: true,
        origin: (origin, callback) => callback(null, isAllowedOrigin(origin)),
    }));
    app.use(cookieParser());

    app.use(express.json({limit: "1mb"}));
    app.use(express.urlencoded({limit: "1mb", extended: false}));
    // Express 5 leaves req.body undefined when the request has no parsable body; handlers expect an object.
    app.use((req: Request, res: Response, next: NextFunction) => {
        if (req.body === undefined) req.body = {};
        next();
    });

    // Logs method, path, status and duration. Bodies, query strings and cookies are not logged
    // because they contain passwords and tokens.
    app.use((req: Request, res: Response, next: NextFunction) => {
        const start = Date.now();
        res.on("finish", () => {
            const path = req.originalUrl.split("?")[0];
            console.log(`${req.method} ${path} ${res.statusCode} ${Date.now() - start}ms`);
        });
        next();
    });
};
