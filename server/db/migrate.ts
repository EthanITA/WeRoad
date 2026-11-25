import { existsSync } from "node:fs";
import { join } from "node:path";
import type { DatabaseSync } from "node:sqlite";
import { pathToFileURL } from "node:url";
import { readMigrationFiles } from "drizzle-orm/migrator";
import { drizzle } from "drizzle-orm/node-sqlite";
import { migrateSync } from "drizzle-orm/sqlite-core/async/session";

type Hook = (client: DatabaseSync) => void;

// A hook runs after only the migrations before it, so it writes into the schema of its own time, not the latest.
export const migrate = async (client: DatabaseSync): Promise<void> => {
  const db = drizzle({ client });
  const migrationsFolder = join(import.meta.dirname, "migrations");
  const migrations = readMigrationFiles({ migrationsFolder });
  const recorded = (name: string): boolean =>
    !!client.prepare("SELECT 1 FROM __drizzle_migrations WHERE name = ?").get(name);
  for (const [index, migration] of migrations.entries()) {
    const hookFile = join(migrationsFolder, migration.name, "before.ts");
    if (!existsSync(hookFile)) continue;
    migrateSync(migrations.slice(0, index), db._.session);
    if (recorded(migration.name)) continue;
    const { default: hook }: { default: Hook } = await import(pathToFileURL(hookFile).href);
    db.transaction(() => hook(client));
  }
  migrateSync(migrations, db._.session);
};
