import {AddressInfo} from "net";
import {afterAll, beforeAll, beforeEach, describe, expect, it} from "vitest";
import {io, Socket as Client, ManagerOptions, SocketOptions} from "socket.io-client";
import {connectDb, disconnectDb, ids, resetDb, startServer, tokens} from "./helpers";
import {messages, MAX_MESSAGES} from "../src/features/social/chat";

const {server, socketServer} = startServer();
let url: string;
const clients: Client[] = [];

const open = (options: Partial<ManagerOptions & SocketOptions> = {}): Client => {
    const client = io(url, {forceNew: true, reconnection: false, transports: ["websocket"], ...options});
    clients.push(client);
    return client;
};

// Connects with the token in the auth handshake field, like a socket.io v4 browser client would.
const connect = (token?: string) => open(token ? {auth: {token}} : {});

const connected = (client: Client) => new Promise<void>((resolve, reject) => {
    client.on("connect", () => resolve());
    client.on("connect_error", e => reject(e));
});

const rejected = (client: Client) => new Promise<string>((resolve, reject) => {
    client.on("connect", () => reject(new Error("connected")));
    client.on("connect_error", e => resolve(e.message));
});

const emit = <T>(client: Client, event: string, arg: unknown) =>
    new Promise<T>(resolve => client.emit(event, arg, (answer: T) => resolve(answer)));

const nextEvent = <T>(client: Client, event: string) => new Promise<T>(resolve => client.once(event, resolve));

beforeAll(async () => {
    await connectDb("chat");
    await new Promise<void>(resolve => server.listen(0, resolve));
    url = `http://localhost:${(server.address() as AddressInfo).port}`;
});
afterAll(async () => {
    clients.splice(0).forEach(client => client.close());
    // Closes the socket.io server and the HTTP server it is attached to.
    await new Promise(resolve => socketServer.close(resolve));
    await disconnectDb();
});
beforeEach(async () => {
    clients.splice(0).forEach(client => client.close());
    messages.length = 0;
    await resetDb();
});

describe("socket chat", () => {
    it("rejects connections without a valid session", async () => {
        expect(await rejected(connect())).toContain("You are not authorized");
        expect(await rejected(connect("unknown-token"))).toContain("You are not authorized");
    });

    it("accepts the token from the auth field, the query string or the cookie", async () => {
        await connected(connect(tokens.alice));
        await connected(open({query: {token: tokens.alice}}));
        await connected(open({extraHeaders: {cookie: `token=${tokens.alice}`}}));
    });

    it("rejects connections from other origins", async () => {
        const local = connected(open({auth: {token: tokens.alice}, extraHeaders: {origin: "http://localhost:5173"}}));
        const evil = rejected(open({auth: {token: tokens.alice}, extraHeaders: {origin: "https://evil.example"}}));
        const evilPolling = rejected(open({
            auth: {token: tokens.alice}, extraHeaders: {origin: "https://evil.example"}, transports: ["polling"],
        }));

        await local;
        expect(await evil).toBe("websocket error");
        expect(await evilPolling).toBe("xhr poll error");
    });

    it("broadcasts messages with the identity from the database", async () => {
        const alice = open({auth: {token: tokens.alice}, query: {_id: "spoofed", name: "Spoofed"}});
        const bob = connect(tokens.bob);
        await Promise.all([connected(alice), connected(bob)]);

        const received = nextEvent<any>(bob, "new-message-sent");
        expect(await emit(alice, "client-message-sent", "  hi all  ")).toBe("ok");

        const message = await received;
        expect(message.message).toBe("hi all");
        expect(message.user).toEqual({_id: ids.alice, name: "Alice", avatar: ""});
        expect(message._id).toMatch(/^[0-9a-f]{24}$/);
    });

    it("sends the history on init", async () => {
        const alice = connect(tokens.alice);
        await connected(alice);
        await emit(alice, "client-message-sent", "first");

        const history = nextEvent<any[]>(alice, "init-messages-published");
        expect(await emit(alice, "init", null)).toBe("ok");
        expect((await history).map(m => m.message)).toEqual(["first"]);
    });

    it("changes the display name for the connection", async () => {
        const alice = connect(tokens.alice);
        await connected(alice);

        expect(await emit(alice, "client-name-sent", "Ally")).toBe(ids.alice);
        const received = nextEvent<any>(alice, "new-message-sent");
        await emit(alice, "client-message-sent", "renamed");
        expect((await received).user.name).toBe("Ally");

        expect(await emit(alice, "client-name-sent", "")).toBe("Name must be a non-empty string");
        expect(await emit(alice, "client-name-sent", "x".repeat(51))).toBe("Name is longer than 50 characters");
    });

    it("rejects invalid messages and keeps only the latest messages", async () => {
        const alice = connect(tokens.alice);
        await connected(alice);

        expect(await emit(alice, "client-message-sent", {evil: true})).toBe("Message must be a non-empty string");
        expect(await emit(alice, "client-message-sent", "x".repeat(1001))).toBe("Message is longer than 1000 characters");

        for (let i = 0; i < MAX_MESSAGES + 5; i++) await emit(alice, "client-message-sent", `message ${i}`);
        expect(messages).toHaveLength(MAX_MESSAGES);
        expect(messages[0].message).toBe("message 5");
    });
});
