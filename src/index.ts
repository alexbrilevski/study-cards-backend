import express from "express";
import http from "http";
import socketIo from "socket.io";
import mongoose from "mongoose";
import {MONGO_DB_URI, PORT} from "./config";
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

mongoose.connect(MONGO_DB_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
    useFindAndModify: false,
    useCreateIndex: true,
})
    .then(() => {
        console.log("MongoDB connected");
        server.listen(PORT, () => console.log(`Study cards backend listening on port ${PORT}`));
    })
    .catch(e => {
        console.error("MongoDB connection error:", e.message);
        process.exit(1);
    });

process.on("unhandledRejection", reason => {
    console.error("Unhandled rejection:", reason);
});
