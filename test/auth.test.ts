import {afterAll, beforeAll, beforeEach, describe, expect, it, vi} from "vitest";
import User from "../src/features/auth/models/user";
import {API, PASSWORD, connectDb, cookie, disconnectDb, ids, keys, resetDb, startServer, tokens} from "./helpers";

const sentMails: Array<{to: string, subject: string, html: string}> = [];
vi.mock("../src/features/auth/helpers/mailer", () => ({
    sendMail: async (to: string, subject: string, html: string) => {
        sentMails.push({to, subject, html});
        return {accepted: [to]};
    },
}));

const USER_FIELDS = [
    "_id", "created", "email", "isAdmin", "name", "publicCardPacksCount", "rememberMe", "token",
    "tokenDeathTime", "updated", "verified",
];
const SECRET_FIELDS = ["password", "resetPasswordToken", "resetPasswordTokenDeathTime"];

const {api} = startServer();

beforeAll(() => connectDb("auth"));
afterAll(() => disconnectDb());
beforeEach(async () => {
    sentMails.length = 0;
    await resetDb();
});

describe("POST /auth/register", () => {
    it("creates a user without returning secrets", async () => {
        const res = await api().post(`${API}/auth/register`).send({email: "new@example.com", password: PASSWORD});

        expect(res.status).toBe(201);
        expect(keys(res.body)).toEqual(["addedUser"]);
        expect(res.body.addedUser).toMatchObject({
            email: "new@example.com", name: "new@example.com", isAdmin: false, verified: false, publicCardPacksCount: 0,
        });
        SECRET_FIELDS.forEach(field => expect(res.body.addedUser).not.toHaveProperty(field));
    });

    it("rejects an existing email", async () => {
        const res = await api().post(`${API}/auth/register`).send({email: "alice@example.com", password: PASSWORD});
        expect(res.status).toBe(400);
        expect(res.body.error).toBe("Email already exists");
    });

    it("rejects an invalid email or short password", async () => {
        const badEmail = await api().post(`${API}/auth/register`).send({email: "nope", password: PASSWORD});
        const shortPassword = await api().post(`${API}/auth/register`).send({email: "x@example.com", password: "short"});
        expect(badEmail.status).toBe(400);
        expect(shortPassword.status).toBe(400);
        expect(typeof badEmail.body.error).toBe("string");
    });
});

describe("POST /auth/login", () => {
    it("logs in, sets an httpOnly cookie with a new random token", async () => {
        const res = await api().post(`${API}/auth/login`).send({email: "alice@example.com", password: PASSWORD});

        expect(res.status).toBe(200);
        expect(keys(res.body)).toEqual(USER_FIELDS);
        expect(res.body.token).toMatch(/^[0-9a-f]{64}$/);
        expect(res.body.token).not.toBe(tokens.alice);
        const setCookie = String(res.headers["set-cookie"]);
        expect(setCookie).toContain(`token=${res.body.token}`);
        expect(setCookie).toMatch(/HttpOnly/i);
    });

    it("keeps the session for 7 days with rememberMe and 3 hours without", async () => {
        const remembered = await api().post(`${API}/auth/login`)
            .send({email: "alice@example.com", password: PASSWORD, rememberMe: true});
        const notRemembered = await api().post(`${API}/auth/login`).send({email: "bob@example.com", password: PASSWORD});

        const hours = (body: any) => (body.tokenDeathTime - Date.now()) / 3600000;
        expect(remembered.body.rememberMe).toBe(true);
        expect(hours(remembered.body)).toBeGreaterThan(7 * 24 - 1);
        expect(hours(notRemembered.body)).toBeGreaterThan(2.9);
        expect(hours(notRemembered.body)).toBeLessThan(3.1);
    });

    it("returns the same error for a wrong password and an unknown email, without echoing the password", async () => {
        const wrongPassword = await api().post(`${API}/auth/login`).send({email: "alice@example.com", password: "wrong-pass"});
        const unknownEmail = await api().post(`${API}/auth/login`).send({email: "nobody@example.com", password: PASSWORD});

        expect(wrongPassword.status).toBe(400);
        expect(unknownEmail.status).toBe(400);
        expect(wrongPassword.body.error).toBe(unknownEmail.body.error);
        expect(JSON.stringify(wrongPassword.body)).not.toContain("wrong-pass");
    });

    it("rejects a request without a body", async () => {
        expect((await api().post(`${API}/auth/login`)).status).toBe(400);
        expect((await api().post(`${API}/auth/forgot`)).status).toBe(400);
    });

    it("rejects non-string credentials", async () => {
        const res = await api().post(`${API}/auth/login`)
            .send({email: {$ne: null}, password: ["12345678", "1", "1", "1", "1", "1", "1", "1"]});
        expect(res.status).toBe(400);
    });
});

describe("POST /auth/me", () => {
    it("returns the current user without secrets", async () => {
        const res = await api().post(`${API}/auth/me`).set(cookie(tokens.alice)).send({});

        expect(res.status).toBe(200);
        expect(keys(res.body)).toEqual(USER_FIELDS);
        expect(res.body).toMatchObject({_id: ids.alice, email: "alice@example.com", name: "Alice"});
        expect(String(res.headers["set-cookie"])).toContain(`token=${tokens.alice}`);
    });

    it("accepts the token from the body or the query string", async () => {
        const fromBody = await api().post(`${API}/auth/me`).send({token: tokens.alice});
        const fromQuery = await api().post(`${API}/auth/me?token=${tokens.alice}`).send({});
        expect(fromBody.status).toBe(200);
        expect(fromQuery.status).toBe(200);
    });

    it("extends the session on every request", async () => {
        await User.updateOne({_id: ids.alice}, {tokenDeathTime: Date.now() + 1000}).exec();
        const res = await api().post(`${API}/auth/me`).set(cookie(tokens.alice)).send({});
        expect(res.body.tokenDeathTime).toBeGreaterThan(Date.now() + 2 * 3600000);
    });

    it("rejects missing, unknown and expired tokens", async () => {
        await User.updateOne({_id: ids.bob}, {tokenDeathTime: Date.now() - 1000}).exec();

        expect((await api().post(`${API}/auth/me`).send({})).status).toBe(401);
        expect((await api().post(`${API}/auth/me`).set(cookie("unknown")).send({})).status).toBe(401);
        const expired = await api().post(`${API}/auth/me`).set(cookie(tokens.bob)).send({});
        expect(expired.status).toBe(401);
        expect(expired.body).toEqual({error: "You are not authorized"});
    });

    it("rejects query operators in place of the token", async () => {
        expect((await api().post(`${API}/auth/me`).send({token: {$ne: null}})).status).toBe(401);
        expect((await api().post(`${API}/auth/me?token[$ne]=x`).send({})).status).toBe(401);
        expect((await api().post(`${API}/auth/me`).send({token: {$regex: ".*"}})).status).toBe(401);
    });
});

describe("PUT /auth/me", () => {
    it("updates the name and avatar", async () => {
        const res = await api().put(`${API}/auth/me`).set(cookie(tokens.alice))
            .send({name: "Alice B", avatar: "https://example.com/a.png"});

        expect(res.status).toBe(200);
        expect(keys(res.body)).toEqual(["token", "tokenDeathTime", "updatedUser"]);
        expect(res.body.updatedUser).toMatchObject({name: "Alice B", avatar: "https://example.com/a.png"});
        SECRET_FIELDS.forEach(field => expect(res.body.updatedUser).not.toHaveProperty(field));
    });

    it("keeps the other field when only one is sent", async () => {
        const res = await api().put(`${API}/auth/me`).set(cookie(tokens.alice)).send({name: "Only name"});
        expect(res.body.updatedUser.name).toBe("Only name");
    });

    it("requires a name or an avatar", async () => {
        const res = await api().put(`${API}/auth/me`).set(cookie(tokens.alice)).send({});
        expect(res.status).toBe(400);
    });
});

describe("DELETE /auth/me", () => {
    it("logs out and invalidates the token on the server", async () => {
        const res = await api().delete(`${API}/auth/me`).set(cookie(tokens.alice));

        expect(res.status).toBe(200);
        expect(res.body).toEqual({info: "Logged out"});
        expect(res.headers["set-cookie"]).toHaveLength(1);
        expect(String(res.headers["set-cookie"])).toMatch(/^token=;/);
        expect((await api().post(`${API}/auth/me`).set(cookie(tokens.alice)).send({})).status).toBe(401);
    });
});

describe("password recovery", () => {
    it("sends a reset link built on the server, ignoring client-supplied HTML", async () => {
        const res = await api().post(`${API}/auth/forgot`)
            .send({email: "alice@example.com", message: "<b>phishing</b> $token$", from: "evil@example.com"});

        expect(res.status).toBe(200);
        expect(res.body).toEqual({info: "Sent", success: true});
        expect(sentMails).toHaveLength(1);
        expect(sentMails[0].to).toBe("alice@example.com");
        expect(sentMails[0].html).not.toContain("phishing");
        expect(sentMails[0].html).toMatch(/http:\/\/localhost:5173\/#\/create-new-password\/[0-9a-f]{64}/);
    });

    it("rejects invalid and unknown emails", async () => {
        expect((await api().post(`${API}/auth/forgot`).send({email: "nope"})).status).toBe(400);
        expect((await api().post(`${API}/auth/forgot`).send({email: "nobody@example.com"})).status).toBe(404);
        expect(sentMails).toHaveLength(0);
    });

    it("sets a new password with a single-use token and ends existing sessions", async () => {
        await api().post(`${API}/auth/forgot`).send({email: "alice@example.com"});
        const resetPasswordToken = sentMails[0].html.match(/create-new-password\/([0-9a-f]{64})/)![1];

        const res = await api().post(`${API}/auth/set-new-password`).send({resetPasswordToken, password: "new-password"});
        expect(res.status).toBe(200);
        expect(res.body).toEqual({info: "New password set"});

        const reused = await api().post(`${API}/auth/set-new-password`).send({resetPasswordToken, password: "other-password"});
        expect(reused.status).toBe(401);

        expect((await api().post(`${API}/auth/me`).set(cookie(tokens.alice)).send({})).status).toBe(401);
        const login = await api().post(`${API}/auth/login`).send({email: "alice@example.com", password: "new-password"});
        expect(login.status).toBe(200);
    });

    it("rejects expired, unknown and non-string reset tokens", async () => {
        await User.updateOne({_id: ids.bob}, {resetPasswordToken: "expired", resetPasswordTokenDeathTime: Date.now() - 1}).exec();

        const expired = await api().post(`${API}/auth/set-new-password`).send({resetPasswordToken: "expired", password: PASSWORD});
        const unknown = await api().post(`${API}/auth/set-new-password`).send({resetPasswordToken: "unknown", password: PASSWORD});
        const injected = await api().post(`${API}/auth/set-new-password`)
            .send({resetPasswordToken: {$ne: null}, password: "hacked-password"});
        const shortPassword = await api().post(`${API}/auth/set-new-password`).send({resetPasswordToken: "x", password: "short"});

        expect(expired.status).toBe(401);
        expect(unknown.status).toBe(401);
        expect(injected.status).toBe(400);
        expect(shortPassword.status).toBe(400);
    });
});

describe("GET /auth (admin)", () => {
    it("lists all users without secrets for admins only", async () => {
        const forbidden = await api().get(`${API}/auth`).set(cookie(tokens.alice));
        const res = await api().get(`${API}/auth`).set(cookie(tokens.admin));

        expect(forbidden.status).toBe(403);
        expect(res.status).toBe(200);
        expect(res.body.users).toHaveLength(4);
        expect(JSON.stringify(res.body)).not.toMatch(/password|"token"/);
    });
});

describe("POST /auth/block (admin)", () => {
    it("blocks a user and their packs", async () => {
        const res = await api().post(`${API}/auth/block`).set(cookie(tokens.admin)).send({id: ids.bob, blockReason: "spam"});

        expect(res.status).toBe(200);
        expect(res.body).toEqual({user: "blocked", blockedCardPacksCount: 1});
        const bob = await User.findById(ids.bob).lean().exec();
        expect(bob).toMatchObject({isBlocked: true, blockReason: "spam", blockUserId: ids.admin});

        const packs = await api().get(`${API}/cards/pack?pageCount=50`).set(cookie(tokens.alice));
        expect(packs.body.cardPacks.map((p: any) => p._id)).not.toContain(ids.bobPack);
    });

    it("rejects non-admins, invalid ids and blocking yourself", async () => {
        const notAdmin = await api().post(`${API}/auth/block`).set(cookie(tokens.alice)).send({id: ids.bob});
        const invalidId = await api().post(`${API}/auth/block`).set(cookie(tokens.admin)).send({id: {$ne: null}});
        const self = await api().post(`${API}/auth/block`).set(cookie(tokens.admin)).send({id: ids.admin});
        const unknown = await api().post(`${API}/auth/block`).set(cookie(tokens.admin)).send({id: "6a00000000000000000000ff"});

        expect(notAdmin.status).toBe(403);
        expect(invalidId.status).toBe(400);
        expect(self.status).toBe(400);
        expect(unknown.status).toBe(400);
        expect((await User.findById(ids.bob).lean().exec())!.isBlocked).toBeUndefined();
    });

    it("reports an already blocked user", async () => {
        const res = await api().post(`${API}/auth/block`).set(cookie(tokens.admin)).send({id: ids.mallory});
        expect(res.status).toBe(200);
        expect(res.body).toEqual({warning: "User is already blocked"});
    });
});
