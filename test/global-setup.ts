import {MongoMemoryServer} from "mongodb-memory-server";
import type {TestProject} from "vitest/node";

declare module "vitest" {
    export interface ProvidedContext {
        mongoUri: string;
    }
}

let mongod: MongoMemoryServer;

// Starts one in-memory MongoDB for the whole test run. Each test file uses its own database.
export async function setup(project: TestProject) {
    mongod = await MongoMemoryServer.create();
    project.provide("mongoUri", mongod.getUri());
}

export async function teardown() {
    await mongod.stop();
}
