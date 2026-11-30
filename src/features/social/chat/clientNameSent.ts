import {Answer, MAX_NAME_LENGTH, UserInMessage} from "./index";

// Changes the name shown in the chat for this connection. The account name is not changed.
export const clientNameSent = (user: UserInMessage) => (arg: unknown, answer: Answer) => {
    const reply = (response: string) => typeof answer === "function" && answer(response);
    const name = typeof arg === "string" ? arg.trim() : "";

    if (!name) return reply("Name must be a non-empty string");
    if (name.length > MAX_NAME_LENGTH) return reply(`Name is longer than ${MAX_NAME_LENGTH} characters`);

    user.name = name;
    reply(user._id);
};
