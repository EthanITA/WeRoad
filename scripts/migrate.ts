import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { DatabaseSync } from "node:sqlite";
import z from "zod";
import { migrate } from "../server/db/migrate.ts";

const { DATABASE_FILE } = z.object({ DATABASE_FILE: z.string().default(".data/weroad.db") }).parse(process.env);

mkdirSync(dirname(DATABASE_FILE), { recursive: true });
const client = new DatabaseSync(DATABASE_FILE);
await migrate(client);
client.close();
console.log(`Migrated ${DATABASE_FILE}`);
