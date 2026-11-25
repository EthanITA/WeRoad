import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { migrate } from "../server/db/migrate.ts";
import { env } from "../server/utils/env.ts";

mkdirSync(dirname(env.DATABASE_FILE), { recursive: true });
const client = new DatabaseSync(env.DATABASE_FILE);
await migrate(client);
client.close();
console.log(`Migrated ${env.DATABASE_FILE}`);
