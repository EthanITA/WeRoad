import { DatabaseSync } from "node:sqlite";
import { drizzle } from "drizzle-orm/node-sqlite";
import { env } from "./env.ts";

export const db = drizzle({ client: new DatabaseSync(env.DATABASE_FILE, { readOnly: true }) });
