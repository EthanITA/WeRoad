import { DatabaseSync } from "node:sqlite";
import { drizzle } from "drizzle-orm/node-sqlite";
import { expect, it } from "vitest";
import { migrate } from "../server/db/migrate.ts";
import { faqs, tours } from "../server/db/schema.ts";
import { findTrips } from "../server/utils/search.ts";
import { loadCases } from "./cases.ts";

it("expects on every turn what the real search returns for the expected filter", async () => {
  const client = new DatabaseSync(":memory:");
  await migrate(client);
  const db = drizzle({ client });
  const tourIds = new Set((await db.select({ id: tours.id }).from(tours)).map(({ id }) => id));
  const faqIds = new Set((await db.select({ id: faqs.id }).from(faqs)).map(({ id }) => id));
  const problems: string[] = [];
  for (const { id, today, turns } of loadCases()) {
    for (const [index, turn] of turns.entries()) {
      const where = `${id} turn ${index + 1}`;
      const { results, relaxed } = await findTrips({ db, filter: turn.filter, today });
      const shown = new Set(results.flatMap((trip) => trip.tours.map((tour) => tour.id)));
      const [first] = results;
      const steps = JSON.stringify(relaxed);
      if (steps !== JSON.stringify(turn.relaxed)) problems.push(`${where} relaxes ${steps}`);
      if (turn.firstTrip && first?.id !== turn.firstTrip) problems.push(`${where} ranks trip ${first?.id} first`);
      problems.push(
        ...turn.mustShow.filter((tour) => !shown.has(tour)).map((tour) => `${where} does not show ${tour}`),
        ...turn.mustNotShow.filter((tour) => shown.has(tour)).map((tour) => `${where} shows ${tour}`),
        ...turn.mustNotShow.filter((tour) => !tourIds.has(tour)).map((tour) => `${where} hides unknown ${tour}`),
        ...turn.faq.filter((faq) => !faqIds.has(faq)).map((faq) => `${where} cites unknown FAQ ${faq}`),
      );
    }
  }
  client.close();
  expect(problems).toEqual([]);
});
