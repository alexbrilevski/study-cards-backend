import crypto from "crypto";
import {Server} from "socket.io";
import {Answer, MAX_MESSAGE_LENGTH, MAX_MESSAGES, Message, messages, UserInMessage} from "./index";

export const clientMessageSent = (socketServer: Server, user: UserInMessage) => (arg: unknown, answer: Answer) => {
    const reply = (response: string) => typeof answer === "function" && answer(response);
    const text = typeof arg === "string" ? arg.trim() : "";

    if (!text) return reply("Message must be a non-empty string");
    if (text.length > MAX_MESSAGE_LENGTH) return reply(`Message is longer than ${MAX_MESSAGE_LENGTH} characters`);

    reply("ok");

    const newMessage: Message = {
        _id: crypto.randomBytes(12).toString("hex"),
        message: text,
        user: {_id: user._id, name: user.name, avatar: user.avatar},
    };
    messages.push(newMessage);
    if (messages.length > MAX_MESSAGES) messages.splice(0, messages.length - MAX_MESSAGES);

    socketServer.emit("new-message-sent", newMessage);
};
