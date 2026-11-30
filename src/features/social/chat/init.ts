import {Socket} from "socket.io";
import {Answer, messages} from "./index";

export const init = (socket: Socket) => (arg: unknown, answer: Answer) => {
    socket.emit("init-messages-published", messages);
    if (typeof answer === "function") answer("ok");
};
