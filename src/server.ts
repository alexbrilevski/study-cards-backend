import express from "express";
import http from "http";
import socketIo from "socket.io";
import {appUse, isAllowedOrigin} from "./app";
import {routes} from "./routes";
import {authenticateSocket, onConnect} from "./features/social/chat";

const toOrigin = (url: string): string => {
    try {
        return new URL(url).origin;
    } catch {
        return url;
    }
};

// Creates the HTTP server with the API and the chat. It does not connect to MongoDB or start listening.
export const createServer = () => {
    const app = express();

    appUse(app);
    routes(app);

    const server = http.createServer(app);
    const socketServer = socketIo(server, {
        // socket.io v2 accepts a function here, but its type definitions only allow strings.
        // It passes the Origin header, the Referer header (a full URL), or "*" when neither is present.
        origins: ((origin: string, callback: (error: string | null, success: boolean) => void) =>
            callback(null, isAllowedOrigin(origin === "*" ? undefined : toOrigin(origin)))) as any,
    });

    socketServer.use(authenticateSocket);
    socketServer.on("connection", onConnect(socketServer));

    return {app, server, socketServer};
};
