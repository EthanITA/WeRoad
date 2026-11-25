import z from "zod";
import { migrate } from "../server/db/migrate.ts";

const { DATABASE_FILE } = z.object({ DATABASE_FILE: z.string().default(".data/weroad.db") }).parse(process.env);

await migrate(DATABASE_FILE);
console.log(`Migrated ${DATABASE_FILE}`);
