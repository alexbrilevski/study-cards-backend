import {Express, Request, Response} from "express";
import {API_PREFIX} from "./config";
import auth from "./features/auth";
import cards from "./features/cards";
import social from "./features/social";

export const routes = (app: Express) => {
    app.use(API_PREFIX + "/auth", auth);
    app.use(API_PREFIX + "/cards", cards);
    app.use(API_PREFIX + "/social", social);

    // Returns the difference between the server time and the client time sent as `frontTime`.
    app.all(API_PREFIX + "/ping", (req: Request, res: Response) => {
        const backTime = Date.now();
        const rawFrontTime = (req.body && req.body.frontTime) || req.query.frontTime;
        const frontTime = Number(rawFrontTime);
        const isFrontTimeValid = rawFrontTime !== undefined && isFinite(frontTime) && frontTime <= backTime;

        res.status(200).json({
            ping: isFrontTimeValid ? backTime - frontTime : null,
            backTime,
            frontTime: isFrontTimeValid ? frontTime : null,
            info: isFrontTimeValid ? undefined : "Send your current time as frontTime (ms since epoch)",
        });
    });

    app.use((req: Request, res: Response) => {
        res.status(404).json({error: "Not found", method: req.method, path: req.path});
    });
};
