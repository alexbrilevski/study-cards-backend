import {afterAll, beforeAll, beforeEach, describe, expect, it} from "vitest";
import mongoose from "mongoose";
import User from "../src/features/auth/models/user";
import CardsPack from "../src/features/cards/models/cardsPack";
import Card from "../src/features/cards/models/card";
import Grade from "../src/features/cards/models/grade";
import {API, connectDb, cookie, disconnectDb, ids, keys, resetDb, startServer, tokens} from "./helpers";

const PACK_LIST_FIELDS = [
    "cardPacks", "cardPacksTotalCount", "maxCardsCount", "minCardsCount", "page", "pageCount", "token", "tokenDeathTime",
];
const PACK_FIELDS = [
    "_id", "cardsCount", "created", "deckCover", "grade", "name", "path", "private", "rating", "shots", "type", "updated",
    "user_id", "user_name",
];
const CARD_LIST_FIELDS = [
    "cards", "cardsTotalCount", "maxGrade", "minGrade", "packCreated", "packDeckCover", "packName", "packPrivate",
    "packUpdated", "packUserId", "page", "pageCount", "token", "tokenDeathTime",
];
const CARD_FIELDS = [
    "_id", "answer", "cardsPack_id", "comments", "created", "grade", "question", "rating", "shots", "type", "updated",
    "user_id",
];

const {api} = startServer();

const getPacks = (query: string, token = tokens.alice) => api().get(`${API}/cards/pack${query}`).set(cookie(token));
const getCards = (query: string, token = tokens.alice) =>
    api().get(`${API}/cards/card?cardsPack_id=${ids.alicePublicPack}${query}`).set(cookie(token));
const packIds = (body: any) => body.cardPacks.map((p: any) => p._id);
const cardIds = (body: any) => body.cards.map((c: any) => c._id);

beforeAll(() => connectDb("cards"));
afterAll(() => disconnectDb());
beforeEach(() => resetDb());

describe("GET /cards/pack", () => {
    it("requires authentication", async () => {
        expect((await api().get(`${API}/cards/pack`)).status).toBe(401);
    });

    it("lists public, non-blocked packs, newest first", async () => {
        const res = await getPacks("");

        expect(res.status).toBe(200);
        expect(keys(res.body)).toEqual(PACK_LIST_FIELDS);
        expect(keys(res.body.cardPacks[0])).toEqual(PACK_FIELDS);
        expect(packIds(res.body)).toEqual([ids.bobPack, ids.alicePublicPack]);
        expect(res.body).toMatchObject({
            cardPacksTotalCount: 2, page: 1, pageCount: 4, minCardsCount: 1, maxCardsCount: 3, token: tokens.alice,
        });
    });

    it("includes private packs when listing your own", async () => {
        const own = await getPacks(`?user_id=${ids.alice}`);
        const others = await getPacks(`?user_id=${ids.bob}`);

        expect(packIds(own.body)).toEqual([ids.alicePublicPack, ids.alicePrivatePack]);
        expect(own.body).toMatchObject({minCardsCount: 1, maxCardsCount: 3});
        expect(packIds(others.body)).toEqual([ids.bobPack]);
        expect(packIds((await getPacks(`?user_id=${ids.alice}`, tokens.bob)).body)).toEqual([ids.alicePublicPack]);
    });

    it("searches by name case-insensitively and treats special characters literally", async () => {
        expect(packIds((await getPacks("?packName=SPANISH")).body)).toEqual([ids.bobPack]);

        const parenthesis = await getPacks("?packName=(");
        expect(parenthesis.status).toBe(200);
        expect(packIds(parenthesis.body)).toEqual([ids.alicePublicPack]);
        expect((await getPacks("?packName=.*")).body.cardPacksTotalCount).toBe(0);
    });

    it("sorts by a field: 0 descending, 1 ascending", async () => {
        expect(packIds((await getPacks("?sortPacks=1cardsCount")).body)).toEqual([ids.bobPack, ids.alicePublicPack]);
        expect(packIds((await getPacks("?sortPacks=0cardsCount")).body)).toEqual([ids.alicePublicPack, ids.bobPack]);
    });

    it("filters by cards count", async () => {
        const res = await getPacks("?min=3&max=3");
        expect(packIds(res.body)).toEqual([ids.alicePublicPack]);
        expect(res.body.cardPacksTotalCount).toBe(1);
    });

    it("paginates, falls back to page 1 and caps pageCount at 50", async () => {
        const second = await getPacks("?pageCount=1&page=2");
        expect(packIds(second.body)).toEqual([ids.alicePublicPack]);
        expect(second.body).toMatchObject({page: 2, pageCount: 1, cardPacksTotalCount: 2});

        const outOfRange = await getPacks("?pageCount=1&page=99");
        expect(outOfRange.body.page).toBe(1);
        expect(packIds(outOfRange.body)).toEqual([ids.bobPack]);

        expect((await getPacks("?pageCount=1000")).body.pageCount).toBe(50);
    });

    it("pages through packs with equal sort values without repeating or skipping any", async () => {
        const sameTime = new Date(Date.UTC(2026, 5, 1));
        const extraIds = ["6b0000000000000000000011", "6b0000000000000000000012", "6b0000000000000000000013"];
        await CardsPack.collection.insertMany(extraIds.map(id => ({
            _id: new mongoose.Types.ObjectId(id), user_id: new mongoose.Types.ObjectId(ids.bob), user_name: "Bob",
            private: false, name: "Tie " + id.slice(-2), path: "/def", grade: 0, shots: 0, cardsCount: 2,
            type: "pack", rating: 0, created: sameTime, updated: sameTime,
        })));

        const seen: string[] = [];
        for (let page = 1; page <= 5; page++) seen.push(...packIds((await getPacks(`?pageCount=1&page=${page}`)).body));

        // Equal "updated" times are ordered by _id, in the same direction as the main sort.
        expect(seen).toEqual([...extraIds].reverse().concat(ids.bobPack, ids.alicePublicPack));
    });

    it("shows blocked packs only to admins", async () => {
        expect(packIds((await getPacks("?block=1")).body)).not.toContain(ids.malloryPack);
        expect(packIds((await getPacks("?block=1", tokens.admin)).body)).toContain(ids.malloryPack);
    });
});

describe("POST /cards/pack", () => {
    it("creates a pack and updates the public packs count", async () => {
        const res = await api().post(`${API}/cards/pack`).set(cookie(tokens.alice))
            .send({cardsPack: {name: "New pack", deckCover: "cover.png"}});

        expect(res.status).toBe(201);
        expect(keys(res.body)).toEqual(["newCardsPack", "token", "tokenDeathTime"]);
        expect(res.body.newCardsPack).toMatchObject({
            name: "New pack", deckCover: "cover.png", private: false, cardsCount: 0, user_id: ids.alice, user_name: "Alice",
        });
        expect((await User.findById(ids.alice).lean().exec())!.publicCardPacksCount).toBe(2);
    });

    it("uses defaults for missing fields", async () => {
        const res = await api().post(`${API}/cards/pack`).set(cookie(tokens.alice)).send({cardsPack: {}});
        expect(res.body.newCardsPack).toMatchObject({name: "no Name", path: "/def", type: "pack", grade: 0, shots: 0});
    });

    it("rejects a missing pack and an invalid grade", async () => {
        expect((await api().post(`${API}/cards/pack`).set(cookie(tokens.alice)).send({})).status).toBe(400);
        const badGrade = await api().post(`${API}/cards/pack`).set(cookie(tokens.alice)).send({cardsPack: {grade: 6}});
        expect(badGrade.status).toBe(400);
        expect(badGrade.body.error).toBe("Invalid grade 6, it must be between 0 and 5");
    });
});

describe("PUT /cards/pack", () => {
    it("updates the owner's pack", async () => {
        const res = await api().put(`${API}/cards/pack`).set(cookie(tokens.alice))
            .send({cardsPack: {_id: ids.alicePublicPack, name: "Renamed", private: true}});

        expect(res.status).toBe(200);
        expect(keys(res.body)).toEqual(["token", "tokenDeathTime", "updatedCardsPack"]);
        expect(res.body.updatedCardsPack).toMatchObject({name: "Renamed", private: true, cardsCount: 3});
    });

    it("updates the owner's public packs count when the pack is made private or public", async () => {
        const publicCount = async () => (await User.findById(ids.alice).lean().exec())!.publicCardPacksCount;
        const put = (cardsPack: object) => api().put(`${API}/cards/pack`).set(cookie(tokens.alice))
            .send({cardsPack: {_id: ids.alicePublicPack, ...cardsPack}});

        await put({private: true});
        expect(await publicCount()).toBe(0);

        await put({private: false});
        expect(await publicCount()).toBe(1);

        await User.updateOne({_id: ids.alice}, {publicCardPacksCount: 7}).exec();
        await put({name: "Renamed"});
        expect(await publicCount()).toBe(7); // not recounted when privacy doesn't change
    });

    it("rejects other users, unknown and missing ids", async () => {
        const put = (body: object, token = tokens.alice) => api().put(`${API}/cards/pack`).set(cookie(token)).send(body);

        expect((await put({cardsPack: {_id: ids.alicePublicPack, name: "x"}}, tokens.bob)).status).toBe(400);
        expect((await put({cardsPack: {_id: "6b00000000000000000000ff", name: "x"}})).status).toBe(400);
        expect((await put({cardsPack: {name: "x"}})).status).toBe(400);
        expect((await put({cardsPack: {_id: {$ne: null}, name: "x"}})).status).toBe(400);
        expect((await CardsPack.findById(ids.alicePublicPack).lean().exec())!.name).toBe("JavaScript (basics)");
    });
});

describe("DELETE /cards/pack", () => {
    it("deletes the pack with its cards and grades", async () => {
        const res = await api().delete(`${API}/cards/pack?id=${ids.alicePublicPack}`).set(cookie(tokens.alice));

        expect(res.status).toBe(200);
        expect(keys(res.body)).toEqual(["deletedCardsPack", "token", "tokenDeathTime"]);
        expect(res.body.deletedCardsPack._id).toBe(ids.alicePublicPack);
        // Cleanup runs in the background, give it a moment.
        await new Promise(resolve => setTimeout(resolve, 100));
        expect(await Card.countDocuments({cardsPack_id: ids.alicePublicPack}).exec()).toBe(0);
        expect(await Grade.countDocuments({cardsPack_id: ids.alicePublicPack}).exec()).toBe(0);
        expect((await User.findById(ids.alice).lean().exec())!.publicCardPacksCount).toBe(0);
    });

    it("rejects other users, missing ids and query operators", async () => {
        expect((await api().delete(`${API}/cards/pack?id=${ids.alicePublicPack}`).set(cookie(tokens.bob))).status).toBe(400);
        expect((await api().delete(`${API}/cards/pack`).set(cookie(tokens.alice))).status).toBe(400);
        expect((await api().delete(`${API}/cards/pack?id[$ne]=x`).set(cookie(tokens.alice))).status).toBe(400);
        expect(await CardsPack.countDocuments().exec()).toBe(4);
    });
});

describe("GET /cards/card", () => {
    it("returns cards with the current user's grades, newest first", async () => {
        const res = await getCards("");

        expect(res.status).toBe(200);
        expect(keys(res.body)).toEqual(CARD_LIST_FIELDS);
        expect(keys(res.body.cards[0])).toEqual(CARD_FIELDS);
        expect(cardIds(res.body)).toEqual([ids.aliceCard1, ids.aliceCard2, ids.aliceCard3]);
        expect(res.body.cards.map((c: any) => [c.grade, c.shots])).toEqual([[4, 2], [2, 1], [0, 0]]);
        expect(res.body).toMatchObject({
            packUserId: ids.alice, packName: "JavaScript (basics)", packPrivate: false, packDeckCover: "",
            page: 1, pageCount: 4, cardsTotalCount: 3, minGrade: 0, maxGrade: 6,
        });
    });

    it("does not show other users' grades", async () => {
        const res = await getCards("", tokens.bob);
        expect(res.body.cards.map((c: any) => c.grade)).toEqual([0, 0, 0]);
    });

    it("sorts by grade with the existing direction (0grade ascending, 1grade descending)", async () => {
        expect(cardIds((await getCards("&sortCards=0grade")).body)).toEqual([ids.aliceCard3, ids.aliceCard2, ids.aliceCard1]);
        expect(cardIds((await getCards("&sortCards=1grade")).body)).toEqual([ids.aliceCard1, ids.aliceCard2, ids.aliceCard3]);
    });

    it("sorts by other fields: 0 descending, 1 ascending", async () => {
        expect(cardIds((await getCards("&sortCards=1question")).body)).toEqual([ids.aliceCard3, ids.aliceCard1, ids.aliceCard2]);
        expect(cardIds((await getCards("&sortCards=0question")).body)).toEqual([ids.aliceCard2, ids.aliceCard1, ids.aliceCard3]);
    });

    it("filters by grade range, question and answer", async () => {
        const byGrade = await getCards("&min=1&max=3");
        expect(cardIds(byGrade.body)).toEqual([ids.aliceCard2]);
        expect(byGrade.body.cardsTotalCount).toBe(1);

        expect(cardIds((await getCards("&cardQuestion=CLOSURE")).body)).toEqual([ids.aliceCard1]);
        expect(cardIds((await getCards("&cardAnswer=object")).body)).toEqual([ids.aliceCard3]);
        const special = await getCards("&cardQuestion=(");
        expect(special.status).toBe(200);
        expect(special.body.cards).toEqual([]);
    });

    it("pages through cards with equal sort values without repeating or skipping any", async () => {
        const sameTime = new Date(Date.UTC(2026, 5, 1));
        const extraIds = ["6c0000000000000000000011", "6c0000000000000000000012", "6c0000000000000000000013"];
        await Card.collection.insertMany(extraIds.map(id => ({
            _id: new mongoose.Types.ObjectId(id), cardsPack_id: new mongoose.Types.ObjectId(ids.alicePublicPack),
            user_id: new mongoose.Types.ObjectId(ids.alice), question: "Tie " + id.slice(-2), answer: "A",
            grade: 0, shots: 0, comments: "", type: "card", rating: 0, created: sameTime, updated: sameTime,
        })));

        const pages = async (query: string) => {
            const seen: string[] = [];
            for (let page = 1; page <= 3; page++) seen.push(...cardIds((await getCards(`${query}&pageCount=2&page=${page}`)).body));
            return seen;
        };

        const newestFirst = [...extraIds].reverse().concat(ids.aliceCard1, ids.aliceCard2, ids.aliceCard3);
        expect(await pages("")).toEqual(newestFirst);
        // Grade 0 ties (3 new cards and aliceCard3) keep the update order, then _id.
        expect(await pages("&sortCards=0grade")).toEqual([...extraIds].reverse().concat(ids.aliceCard3, ids.aliceCard2, ids.aliceCard1));
        expect(await pages("&sortCards=1grade")).toEqual([ids.aliceCard1, ids.aliceCard2, ids.aliceCard3, ...extraIds]);
    });

    it("paginates and falls back to page 1", async () => {
        const second = await getCards("&pageCount=2&page=2");
        expect(cardIds(second.body)).toEqual([ids.aliceCard3]);
        expect(second.body).toMatchObject({page: 2, pageCount: 2, cardsTotalCount: 3});

        expect((await getCards("&pageCount=2&page=9")).body.page).toBe(1);
    });

    it("shows a private pack only to its owner", async () => {
        const url = `${API}/cards/card?cardsPack_id=${ids.alicePrivatePack}`;
        const owner = await api().get(url).set(cookie(tokens.alice));
        const other = await api().get(url).set(cookie(tokens.bob));

        expect(owner.status).toBe(200);
        expect(cardIds(owner.body)).toEqual([ids.alicePrivateCard]);
        expect(other.status).toBe(403);
    });

    it("rejects invalid and unknown pack ids", async () => {
        expect((await api().get(`${API}/cards/card?cardsPack_id=x`).set(cookie(tokens.alice))).status).toBe(400);
        expect((await api().get(`${API}/cards/card`).set(cookie(tokens.alice))).status).toBe(400);
        const unknown = await api().get(`${API}/cards/card?cardsPack_id=6b00000000000000000000ff`).set(cookie(tokens.alice));
        expect(unknown.status).toBe(400);
    });
});

describe("POST /cards/card", () => {
    it("creates a card and updates the pack's cards count", async () => {
        const res = await api().post(`${API}/cards/card`).set(cookie(tokens.alice))
            .send({card: {cardsPack_id: ids.alicePublicPack, question: "Q?", answer: "A", questionImg: "q.png"}});

        expect(res.status).toBe(201);
        expect(keys(res.body)).toEqual(["newCard", "token", "tokenDeathTime"]);
        expect(res.body.newCard).toMatchObject({
            cardsPack_id: ids.alicePublicPack, user_id: ids.alice, question: "Q?", answer: "A", questionImg: "q.png",
            grade: 0, shots: 0, type: "card", comments: "",
        });
        expect((await CardsPack.findById(ids.alicePublicPack).lean().exec())!.cardsCount).toBe(4);
    });

    it("uses defaults for missing fields", async () => {
        const res = await api().post(`${API}/cards/card`).set(cookie(tokens.alice))
            .send({card: {cardsPack_id: ids.alicePublicPack}});
        expect(res.body.newCard).toMatchObject({question: "no question", answer: "no answer"});
    });

    it("rejects other users' packs, missing data and invalid grades", async () => {
        const post = (body: object, token = tokens.alice) => api().post(`${API}/cards/card`).set(cookie(token)).send(body);

        expect((await post({card: {cardsPack_id: ids.alicePublicPack}}, tokens.bob)).status).toBe(400);
        expect((await post({})).status).toBe(400);
        expect((await post({card: {question: "Q"}})).status).toBe(400);
        expect((await post({card: {cardsPack_id: ids.alicePublicPack, grade: 6}})).status).toBe(400);
        expect(await Card.countDocuments({cardsPack_id: ids.alicePublicPack}).exec()).toBe(3);
    });
});

describe("PUT /cards/card", () => {
    it("lets the owner update the card", async () => {
        const res = await api().put(`${API}/cards/card`).set(cookie(tokens.alice))
            .send({card: {_id: ids.aliceCard1, question: "New question?", answerImg: "a.png"}});

        expect(res.status).toBe(200);
        expect(keys(res.body)).toEqual(["token", "tokenDeathTime", "updatedCard"]);
        expect(res.body.updatedCard).toMatchObject({question: "New question?", answer: "A function with its scope", answerImg: "a.png"});
    });

    it("lets other users only add comments", async () => {
        const first = await api().put(`${API}/cards/card`).set(cookie(tokens.bob)).send({card: {_id: ids.aliceCard1, comments: "nice"}});
        const second = await api().put(`${API}/cards/card`).set(cookie(tokens.admin))
            .send({card: {_id: ids.aliceCard1, comments: "agreed", question: "ignored"}});
        const edit = await api().put(`${API}/cards/card`).set(cookie(tokens.bob)).send({card: {_id: ids.aliceCard1, question: "x"}});

        expect(first.body.updatedCard.comments).toBe("nice");
        expect(second.body.updatedCard).toMatchObject({comments: "nice\nagreed", question: "What is a closure?"});
        expect(edit.status).toBe(400);
    });

    it("rejects missing and unknown cards", async () => {
        const put = (body: object) => api().put(`${API}/cards/card`).set(cookie(tokens.alice)).send(body);
        expect((await put({})).status).toBe(400);
        expect((await put({card: {question: "x"}})).status).toBe(400);
        expect((await put({card: {_id: "6c00000000000000000000ff", question: "x"}})).status).toBe(400);
    });
});

describe("DELETE /cards/card", () => {
    it("deletes the card with its grades and updates the cards count", async () => {
        const res = await api().delete(`${API}/cards/card?id=${ids.aliceCard1}`).set(cookie(tokens.alice));

        expect(res.status).toBe(200);
        expect(keys(res.body)).toEqual(["deletedCard", "token", "tokenDeathTime"]);
        expect(res.body.deletedCard._id).toBe(ids.aliceCard1);
        expect((await CardsPack.findById(ids.alicePublicPack).lean().exec())!.cardsCount).toBe(2);
        await new Promise(resolve => setTimeout(resolve, 100));
        expect(await Grade.countDocuments({card_id: ids.aliceCard1}).exec()).toBe(0);
    });

    it("rejects other users, missing ids and query operators", async () => {
        expect((await api().delete(`${API}/cards/card?id=${ids.aliceCard1}`).set(cookie(tokens.bob))).status).toBe(400);
        expect((await api().delete(`${API}/cards/card`).set(cookie(tokens.alice))).status).toBe(400);
        expect((await api().delete(`${API}/cards/card?id[$ne]=x`).set(cookie(tokens.alice))).status).toBe(400);
        expect(await Card.countDocuments().exec()).toBe(6);
    });
});

describe("PUT /cards/grade", () => {
    const grade = (body: object, token = tokens.alice) => api().put(`${API}/cards/grade`).set(cookie(token)).send(body);

    it("creates the first grade of a card for the user", async () => {
        const res = await grade({card_id: ids.aliceCard3, grade: 5});

        expect(res.status).toBe(201);
        expect(keys(res.body)).toEqual(["token", "tokenDeathTime", "updatedGrade"]);
        expect(res.body.updatedGrade).toMatchObject({
            card_id: ids.aliceCard3, cardsPack_id: ids.alicePublicPack, user_id: ids.alice, grade: 5, shots: 1,
        });
    });

    it("averages repeated grades", async () => {
        const res = await grade({card_id: ids.aliceCard1, grade: 1});

        expect(res.status).toBe(200);
        expect(res.body.updatedGrade).toMatchObject({grade: 3, shots: 3}); // (4 * 2 + 1) / 3
    });

    it("keeps grades separate per user", async () => {
        const res = await grade({card_id: ids.aliceCard1, grade: 2}, tokens.bob);
        expect(res.status).toBe(201);
        expect(res.body.updatedGrade).toMatchObject({user_id: ids.bob, grade: 2, shots: 1});
    });

    it("rejects grades outside 1-5, missing and unknown cards", async () => {
        expect((await grade({card_id: ids.aliceCard1, grade: 0})).status).toBe(400);
        expect((await grade({card_id: ids.aliceCard1, grade: 6})).status).toBe(400);
        expect((await grade({card_id: ids.aliceCard1})).status).toBe(400);
        expect((await grade({grade: 3})).status).toBe(400);
        expect((await grade({card_id: "6c00000000000000000000ff", grade: 3})).status).toBe(400);
    });
});
