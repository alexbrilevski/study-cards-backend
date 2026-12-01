import mongoose from "mongoose";
import bcrypt from "bcrypt";
import request from "supertest";
import {inject} from "vitest";
import {createServer} from "../src/server";
import User from "../src/features/auth/models/user";
import CardsPack from "../src/features/cards/models/cardsPack";
import Card from "../src/features/cards/models/card";
import Grade from "../src/features/cards/models/grade";
import GeneralChatMessage from "../src/features/social/models/generalChatMessage";

export const API = "/2.0";
export const PASSWORD = "qwerty123";

const oid = (hex: string) => new mongoose.Types.ObjectId(hex);

export const ids = {
    admin: "6a0000000000000000000001",
    alice: "6a0000000000000000000002",
    bob: "6a0000000000000000000003",
    mallory: "6a0000000000000000000004",

    alicePublicPack: "6b0000000000000000000001",
    alicePrivatePack: "6b0000000000000000000002",
    bobPack: "6b0000000000000000000003",
    malloryPack: "6b0000000000000000000004",

    aliceCard1: "6c0000000000000000000001",
    aliceCard2: "6c0000000000000000000002",
    aliceCard3: "6c0000000000000000000003",
    alicePrivateCard: "6c0000000000000000000004",
    bobCard1: "6c0000000000000000000005",
    bobCard2: "6c0000000000000000000006",
};

export const tokens = {
    admin: "admin-token",
    alice: "alice-token",
    bob: "bob-token",
    mallory: "mallory-token",
};

export const cookie = (token: string) => ({Cookie: `token=${token}`});

const IN_A_DAY = () => Date.now() + 24 * 60 * 60 * 1000;

let passwordHash: string;

// Connects mongoose to a database of the shared in-memory server. Use one database name per test file.
export const connectDb = async (dbName: string) => {
    const uri = inject("mongoUri").replace(/\/?$/, "/") + dbName;
    await mongoose.connect(uri, {
        useNewUrlParser: true,
        useUnifiedTopology: true,
        useFindAndModify: false,
        useCreateIndex: true,
    } as any);
    // Make sure unique indexes exist before tests rely on them.
    await Promise.all([User, CardsPack, Card, Grade, GeneralChatMessage].map(model => model.init()));
};

export const disconnectDb = async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
};

const user = (id: string, name: string, extra: Record<string, unknown> = {}) => ({
    _id: oid(id),
    email: `${name.toLowerCase()}@example.com`,
    password: passwordHash,
    rememberMe: false,
    isAdmin: false,
    name,
    verified: true,
    publicCardPacksCount: 0,
    token: tokens[name.toLowerCase() as keyof typeof tokens],
    tokenDeathTime: IN_A_DAY(),
    created: new Date(Date.UTC(2026, 0, 1)),
    updated: new Date(Date.UTC(2026, 0, 1)),
    ...extra,
});

const pack = (id: string, userId: string, userName: string, name: string, cardsCount: number, extra = {}) => ({
    _id: oid(id),
    user_id: oid(userId),
    user_name: userName,
    private: false,
    name,
    path: "/def",
    grade: 0,
    shots: 0,
    cardsCount,
    deckCover: "",
    type: "pack",
    rating: 0,
    ...extra,
});

const card = (id: string, packId: string, userId: string, question: string, answer: string, extra = {}) => ({
    _id: oid(id),
    cardsPack_id: oid(packId),
    user_id: oid(userId),
    question,
    answer,
    grade: 0,
    shots: 0,
    comments: "",
    type: "card",
    rating: 0,
    ...extra,
});

// Replaces all data with a small known data set:
// - admin, alice, bob, and mallory (blocked)
// - alice: a public pack with 3 cards and a private pack with 1 card; bob: a public pack with 2 cards;
//   mallory: a blocked pack
// - alice graded aliceCard1 (4, 2 shots) and aliceCard2 (2, 1 shot)
export const resetDb = async () => {
    passwordHash = passwordHash || await bcrypt.hash(PASSWORD, 4);
    await Promise.all([User, CardsPack, Card, Grade, GeneralChatMessage].map(model => model.deleteMany({}).exec()));

    await User.collection.insertMany([
        user(ids.admin, "Admin", {isAdmin: true}),
        user(ids.alice, "Alice", {publicCardPacksCount: 1}),
        user(ids.bob, "Bob", {publicCardPacksCount: 1}),
        user(ids.mallory, "Mallory", {isBlocked: true, publicCardPacksCount: 1}),
    ]);

    const day = (n: number) => new Date(Date.UTC(2026, 0, n));
    await CardsPack.collection.insertMany([
        pack(ids.alicePublicPack, ids.alice, "Alice", "JavaScript (basics)", 3, {created: day(1), updated: day(4)}),
        pack(ids.alicePrivatePack, ids.alice, "Alice", "Alice drafts", 1, {private: true, created: day(2), updated: day(3)}),
        pack(ids.bobPack, ids.bob, "Bob", "Spanish words", 2, {created: day(3), updated: day(5)}),
        pack(ids.malloryPack, ids.mallory, "Mallory", "Spam", 0, {isBlocked: true, created: day(4), updated: day(6)}),
    ]);

    await Card.collection.insertMany([
        card(ids.aliceCard1, ids.alicePublicPack, ids.alice, "What is a closure?", "A function with its scope",
            {created: day(1), updated: day(3)}),
        card(ids.aliceCard2, ids.alicePublicPack, ids.alice, "What is hoisting?", "Moving declarations up",
            {created: day(1), updated: day(2)}),
        card(ids.aliceCard3, ids.alicePublicPack, ids.alice, "What does typeof null return?", "object",
            {created: day(1), updated: day(1)}),
        card(ids.alicePrivateCard, ids.alicePrivatePack, ids.alice, "Secret question", "Secret answer",
            {created: day(2), updated: day(2)}),
        card(ids.bobCard1, ids.bobPack, ids.bob, "hola", "hello", {created: day(3), updated: day(4)}),
        card(ids.bobCard2, ids.bobPack, ids.bob, "gracias", "thank you", {created: day(3), updated: day(3)}),
    ]);

    await Grade.collection.insertMany([
        {card_id: oid(ids.aliceCard1), user_id: oid(ids.alice), cardsPack_id: oid(ids.alicePublicPack), grade: 4, shots: 2},
        {card_id: oid(ids.aliceCard2), user_id: oid(ids.alice), cardsPack_id: oid(ids.alicePublicPack), grade: 2, shots: 1},
    ]);
};

export const startServer = () => {
    const {app, server, socketServer} = createServer();
    return {app, server, socketServer, api: () => request(app)};
};

// Sorted keys of an object, to check response shapes the frontend relies on.
// "__v" (the mongoose version key) is ignored: it is internal and only present on documents created by mongoose.
export const keys = (value: object) => Object.keys(value).filter(key => key !== "__v").sort();
