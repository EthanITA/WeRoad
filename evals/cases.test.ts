import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { drizzle } from "drizzle-orm/node-sqlite";
import { expect, it } from "vitest";
import z from "zod";
import { migrate } from "../server/db/migrate.ts";
import { faqs, tours, travels } from "../server/db/schema.ts";
import { bookableTours } from "../server/utils/bookable-tours.ts";

const EvalCase = z.object({
  id: z.string(),
  today: z.iso.date(),
  turns: z
    .array(
      z.object({
        faq: z.array(z.int()).optional(),
        firstTrip: z.int().optional(),
        mustShow: z.array(z.string()).min(1),
        mustNotShow: z.array(z.string()),
      }),
    )
    .min(2)
    .max(4),
});

it("names only tours, trips and FAQs that exist, and shows only what bookableTours keeps", async () => {
  const folder = join(import.meta.dirname, "cases");
  const cases = readdirSync(folder).map((file) => ({
    file,
    ...EvalCase.parse(JSON.parse(readFileSync(join(folder, file), "utf8"))),
  }));
  const client = new DatabaseSync(":memory:");
  await migrate(client);
  const db = drizzle({ client });
  const tourIds = new Set((await db.select({ id: tours.id }).from(tours)).map(({ id }) => id));
  const tripIds = new Set((await db.select({ id: travels.id }).from(travels)).map(({ id }) => id));
  const faqIds = new Set((await db.select({ id: faqs.id }).from(faqs)).map(({ id }) => id));
  const bookableOn = new Map<string, Set<string>>();
  for (const { today } of cases) {
    const bookable = bookableTours(today);
    const rows = await db.select({ id: bookable.id }).from(bookable);
    bookableOn.set(today, new Set(rows.map(({ id }) => id)));
  }
  const problems = cases.flatMap(({ file, id, today, turns }) => [
    ...(file === `${id}.json` ? [] : [`${file} holds id ${id}`]),
    ...turns.flatMap(({ faq = [], firstTrip, mustShow, mustNotShow }, index) => {
      const where = `${id} turn ${index + 1}`;
      return [
        ...mustShow.filter((tour) => !bookableOn.get(today)?.has(tour)).map((tour) => `${where} must show ${tour}`),
        ...mustNotShow.filter((tour) => !tourIds.has(tour)).map((tour) => `${where} hides unknown ${tour}`),
        ...mustNotShow.filter((tour) => mustShow.includes(tour)).map((tour) => `${where} shows and hides ${tour}`),
        ...faq.filter((faqId) => !faqIds.has(faqId)).map((faqId) => `${where} cites unknown FAQ ${faqId}`),
        ...(!firstTrip || tripIds.has(firstTrip) ? [] : [`${where} ranks unknown trip ${firstTrip}`]),
      ];
    }),
  ]);
  expect(problems).toEqual([]);
  client.close();
});
