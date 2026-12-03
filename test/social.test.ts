import {afterAll, beforeAll, beforeEach, describe, expect, it, vi} from "vitest";
import Card from "../src/features/cards/models/card";
import {API, connectDb, cookie, disconnectDb, ids, keys, resetDb, startServer, tokens} from "./helpers";

const USER_LIST_FIELDS = [
    "maxPublicCardPacksCount", "minPublicCardPacksCount", "page", "pageCount", "token", "tokenDeathTime", "users",
    "usersTotalCount",
];
const PUBLIC_USER_FIELDS = ["_id", "created", "email", "isAdmin", "name", "publicCardPacksCount", "updated", "verified"];

const {api} = startServer();

const getUsers = (query: string, token = tokens.alice) => api().get(`${API}/social/users${query}`).set(cookie(token));
const userIds = (body: any) => body.users.map((u: any) => u._id).sort();

beforeAll(() => connectDb("social"));
afterAll(() => disconnectDb());
beforeEach(() => resetDb());

describe("GET /social/users", () => {
    it("lists non-blocked users without secrets", async () => {
        const res = await getUsers("");

        expect(res.status).toBe(200);
        expect(keys(res.body)).toEqual(USER_LIST_FIELDS);
        res.body.users.forEach((user: object) => expect(keys(user)).toEqual(PUBLIC_USER_FIELDS));
        expect(userIds(res.body)).toEqual([ids.admin, ids.alice, ids.bob]);
        expect(res.body).toMatchObject({
            usersTotalCount: 3, page: 1, pageCount: 4, minPublicCardPacksCount: 0, maxPublicCardPacksCount: 1,
        });
    });

    it("sorts by the last update, oldest first, by default (existing behavior)", async () => {
        // Every authenticated request updates the user, so the requesting user comes last.
        const res = await getUsers("");
        expect(res.body.users[res.body.users.length - 1]._id).toBe(ids.alice);
    });

    it("sorts by a field, searches by name and paginates", async () => {
        const sorted = await getUsers("?sortUsers=1publicCardPacksCount&pageCount=1");
        expect(sorted.body.users.map((u: any) => u._id)).toEqual([ids.admin]);
        expect(sorted.body.usersTotalCount).toBe(3);

        expect(userIds((await getUsers("?userName=BO")).body)).toEqual([ids.bob]);
        expect((await getUsers("?userName=(")).status).toBe(200);
        expect((await getUsers("?pageCount=1000")).body.pageCount).toBe(50);

        const outOfRange = await getUsers("?pageCount=2&page=99");
        expect(outOfRange.body.page).toBe(1);
        expect(outOfRange.body.users).toHaveLength(2);
    });

    it("pages through users with equal sort values without repeating or skipping any", async () => {
        // All seeded users were created at the same time, so they are ordered by _id.
        const seen: string[] = [];
        for (let page = 1; page <= 3; page++) {
            seen.push(...(await getUsers(`?sortUsers=1created&pageCount=1&page=${page}`)).body.users.map((u: any) => u._id));
        }
        expect(seen).toEqual([ids.admin, ids.alice, ids.bob]);
    });

    it("shows blocked users only to admins", async () => {
        expect(userIds((await getUsers("?block=1")).body)).not.toContain(ids.mallory);
        expect(userIds((await getUsers("?block=1", tokens.admin)).body)).toContain(ids.mallory);
    });
});

describe("GET /social/user", () => {
    it("returns one user without secrets", async () => {
        const res = await api().get(`${API}/social/user?id=${ids.bob}`).set(cookie(tokens.alice));

        expect(res.status).toBe(200);
        expect(keys(res.body)).toEqual(["token", "tokenDeathTime", "user"]);
        expect(keys(res.body.user)).toEqual(PUBLIC_USER_FIELDS);
        expect(res.body.user.name).toBe("Bob");
    });

    it("rejects missing, unknown and non-string ids", async () => {
        const get = (query: string) => api().get(`${API}/social/user${query}`).set(cookie(tokens.alice));
        expect((await get("")).status).toBe(400);
        expect((await get("?id=6a00000000000000000000ff")).status).toBe(400);
        expect((await get("?id[$ne]=x")).status).toBe(400);
    });
});

describe("general chat messages", () => {
    it("posts and lists messages, newest first", async () => {
        const post = (message: string) => api().post(`${API}/social/general/message`).set(cookie(tokens.alice)).send({message});
        const first = await post("hello");
        await post("  second  ");

        expect(first.status).toBe(201);
        expect(keys(first.body)).toEqual(["newGeneralChatMessage", "success", "token", "tokenDeathTime"]);
        expect(first.body.newGeneralChatMessage).toMatchObject({message: "hello", user_id: ids.alice, user_name: "Alice"});

        const res = await api().get(`${API}/social/general/message`).set(cookie(tokens.alice));
        expect(res.status).toBe(200);
        expect(res.body.generalChatMessages.map((m: any) => m.message)).toEqual(["second", "hello"]);
    });

    it("rejects empty, too long and non-string messages", async () => {
        const post = (message: unknown) => api().post(`${API}/social/general/message`).set(cookie(tokens.alice)).send({message});
        expect((await post("   ")).status).toBe(400);
        expect((await post("x".repeat(1001))).status).toBe(400);
        expect((await post({$gt: ""})).status).toBe(400);
    });
});

describe("other routes", () => {
    it("answers /ping with the time difference", async () => {
        const frontTime = Date.now() - 50;
        const res = await api().get(`${API}/ping?frontTime=${frontTime}`);

        expect(res.status).toBe(200);
        expect(res.body.frontTime).toBe(frontTime);
        expect(res.body.ping).toBeGreaterThanOrEqual(50);
        expect((await api().get(`${API}/ping`)).body).toMatchObject({ping: null, frontTime: null});
    });

    it("returns 404 without echoing the request", async () => {
        const res = await api().post(`${API}/unknown?secret=1`).send({password: "secret"});
        expect(res.status).toBe(404);
        expect(res.body).toEqual({error: "Not found", method: "POST", path: `${API}/unknown`});
    });

    it("returns errors as JSON", async () => {
        const invalidJson = await api().post(`${API}/auth/login`).set("Content-Type", "application/json").send("{bad json");
        expect(invalidJson.status).toBe(400);
        expect(typeof invalidJson.body.error).toBe("string");

        // Unexpected errors are logged; the details are not sent.
        const spy = vi.spyOn(Card, "findById").mockImplementationOnce(() => {
            throw new Error("database is down");
        });
        const serverError = await api().delete(`${API}/cards/card?id=${ids.aliceCard1}`).set(cookie(tokens.alice));
        spy.mockRestore();
        expect(serverError.status).toBe(500);
        expect(serverError.body).toEqual({error: "Internal server error"});
    });

    it("returns 400 for ids that are not valid ObjectIds", async () => {
        const requests = [
            api().delete(`${API}/cards/card?id=abc`),
            api().delete(`${API}/cards/pack?id=abc`),
            api().put(`${API}/cards/card`).send({card: {_id: "abc", question: "Q"}}),
            api().put(`${API}/cards/pack`).send({cardsPack: {_id: "abc", name: "x"}}),
            api().post(`${API}/cards/card`).send({card: {cardsPack_id: "abc"}}),
            api().put(`${API}/cards/grade`).send({card_id: "abc", grade: 3}),
            api().get(`${API}/social/user?id=abc`),
        ];
        for (const request of requests) {
            const res = await request.set(cookie(tokens.alice));
            expect(res.status).toBe(400);
            expect(res.body).toEqual({error: "Invalid _id"});
        }

        const packs = await api().get(`${API}/cards/pack?user_id=abc`).set(cookie(tokens.alice));
        expect(packs.status).toBe(400);
        expect(packs.body).toEqual({error: "Invalid user_id"});
    });

    it("refreshes the session cookie on error responses of authenticated requests", async () => {
        const res = await api().put(`${API}/cards/grade`).set(cookie(tokens.alice)).send({});
        expect(res.status).toBe(400);
        expect(String(res.headers["set-cookie"])).toContain(`token=${tokens.alice}`);
    });

    it("allows credentialed CORS requests only from allowed origins", async () => {
        const local = await api().get(`${API}/ping`).set("Origin", "http://localhost:5173");
        const evil = await api().get(`${API}/ping`).set("Origin", "https://evil.example");

        expect(local.headers["access-control-allow-origin"]).toBe("http://localhost:5173");
        expect(local.headers["access-control-allow-credentials"]).toBe("true");
        expect(evil.headers["access-control-allow-origin"]).toBeUndefined();
    });
});
