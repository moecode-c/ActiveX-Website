import type { TestProject } from "vitest/node";
import { MongoMemoryServer } from "mongodb-memory-server";

/**
 * One mongod for the whole run. Each test file gets its own database on it
 * (see setup.ts), so files can run in parallel without seeing each other's rows.
 *
 * Set TEST_MONGODB_URI to point at an existing server instead — CI can use a
 * service container that way and skip the binary download.
 */
export default async function setup(project: TestProject) {
  const external = process.env.TEST_MONGODB_URI;
  if (external) {
    project.provide("mongoUri", external);
    return;
  }

  const server = await MongoMemoryServer.create();
  project.provide("mongoUri", server.getUri());
  return async () => {
    await server.stop();
  };
}

declare module "vitest" {
  export interface ProvidedContext {
    mongoUri: string;
  }
}
