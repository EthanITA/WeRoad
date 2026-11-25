import { DatabaseSync } from "node:sqlite";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-sqlite";
import { assert, expect, it } from "vitest";
import { migrate } from "../db/migrate.ts";
import { tours } from "../db/schema.ts";
import { bookableTours } from "./bookable-tours.ts";

it("hides every departure that can't be booked on the pinned clock", async () => {
  const client = new DatabaseSync(":memory:");
  await migrate(client);
  const db = drizzle({ client });
  const [open] = await db.select().from(tours).where(eq(tours.id, "1-10"));
  assert(open);
  await db.insert(tours).values({ ...open, id: "1-10-full", seatsLeft: 0 });
  const shown = async (today: string): Promise<string[]> => {
    const bookable = bookableTours(today);
    const rows = await db.select({ id: bookable.id }).from(bookable);
    return rows.map(({ id }) => id);
  };
  const onExportDay = await shown("2026-10-16");
  expect(onExportDay).toHaveLength(330);
  expect(onExportDay).toContain("1-10");
  expect(["2-5", "1-2", "1-10-full", "25-1"].filter((id) => onExportDay.includes(id))).toEqual([]);
  expect(await shown("2026-10-15")).toContain("25-1");
  client.close();
});
