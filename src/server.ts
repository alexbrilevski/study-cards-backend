import express from "express";
import http from "http";
import {Server} from "socket.io";
import {appUse, isAllowedOrigin} from "./app";
import {routes} from "./routes";
import {errorHandler} from "./shared/errors";
import {authenticateSocket, onConnect} from "./features/social/chat";

// Creates the HTTP server with the API and the chat. It does not connect to MongoDB or start listening.
export const createServer = () => {
    const app = express();

    appUse(app);
    routes(app);
    app.use(errorHandler);

    const server = http.createServer(app);
    const socketServer = new Server(server, {
        // CORS headers for the HTTP long-polling transport.
        cors: {
            credentials: true,
            origin: (origin, callback) => callback(null, isAllowedOrigin(origin)),
        },
        // CORS does not apply to WebSocket connections, so the origin is checked for every connection here.
        // Otherwise another site could open a chat connection with a visitor's session cookie.
        allowRequest: (req, callback) => callback(null, isAllowedOrigin(req.headers.origin)),
    });

    socketServer.use(authenticateSocket);
    socketServer.on("connection", onConnect(socketServer));

    return {app, server, socketServer};
};
