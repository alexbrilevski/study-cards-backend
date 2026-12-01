import {Server, Socket} from "socket.io";
import {findUserBySessionToken} from "../../auth/helpers/findUserByToken";
import {asString} from "../../../shared/request";
import {init} from "./init";
import {clientMessageSent} from "./clientMessageSent";
import {clientNameSent} from "./clientNameSent";

export type UserInMessage = {
    _id: string,
    name: string,
    avatar: string | null,
}
export type Message = {
    _id: string,
    message: string,
    user: UserInMessage,
}
export type Answer = ((response: unknown) => void) | undefined;

export const MAX_MESSAGES = 100;
export const MAX_MESSAGE_LENGTH = 1000;
export const MAX_NAME_LENGTH = 50;

// The chat lives in memory: the history is lost on restart and only the latest MAX_MESSAGES are kept.
export const messages: Message[] = [];
// Connected users by socket id.
export const users = new Map<string, UserInMessage>();

const readCookie = (cookieHeader: string | undefined, name: string): string => {
    const pair = (cookieHeader || "").split(";").map(part => part.trim()).find(part => part.startsWith(name + "="));
    if (!pair) return "";
    try {
        return decodeURIComponent(pair.slice(name.length + 1));
    } catch {
        return "";
    }
};

// Only logged-in users can connect. The token comes from the cookie, the `auth.token` handshake field
// (`io(url, {auth: {token}})`) or the `token` query parameter.
export const authenticateSocket = (socket: Socket, next: (err?: Error) => void) => {
    const token = readCookie(socket.handshake.headers.cookie, "token")
        || asString(socket.handshake.auth && socket.handshake.auth.token)
        || asString(socket.handshake.query.token);

    findUserBySessionToken(token)
        .then(user => {
            if (!user) return next(new Error("You are not authorized"));

            users.set(socket.id, {_id: String(user._id), name: user.name, avatar: user.avatar || ""});
            next();
        })
        .catch(e => {
            console.error("[chat/authenticateSocket]", e);
            next(new Error("Internal server error"));
        });
};

export const onConnect = (socketServer: Server) => (socket: Socket) => {
    const user = users.get(socket.id);
    if (!user) {
        socket.disconnect(true);
        return;
    }

    socket.on("init", init(socket));
    socket.on("client-message-sent", clientMessageSent(socketServer, user));
    socket.on("client-name-sent", clientNameSent(user));
    socket.on("disconnect", () => users.delete(socket.id));
};
