import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { expect, it, onTestFinished } from "vitest";
import { migrate } from "./migrate.ts";

it("loads the samples once and keeps them through a second migrate", async () => {
  const dir = mkdtempSync(join(tmpdir(), "weroad-"));
  onTestFinished(() => rmSync(dir, { recursive: true }));
  const file = join(dir, "weroad.db");
  await migrate(file);
  await migrate(file);
  const client = new DatabaseSync(file, { readOnly: true });
  const count = (from: string): unknown => client.prepare(`SELECT count(*) AS n FROM ${from}`).get()?.n;
  expect({
    travels: count("travels"),
    tours: count("tours"),
    itineraryDays: count("itinerary_days"),
    faqs: count("faqs"),
    soldOut: count("tours WHERE salesStatus = 'SOLD_OUT'"),
    notAvailable: count("tours WHERE salesStatus = 'NOT_AVAILABLE'"),
    zeroSeats: count("tours WHERE seatsLeft = 0"),
  }).toEqual({
    travels: 50,
    tours: 500,
    itineraryDays: 392,
    faqs: 50,
    soldOut: 10,
    notAvailable: 155,
    zeroSeats: 40,
  });
  expect(client.prepare("SELECT continent, count(*) AS n FROM travels GROUP BY continent").all()).toEqual([
    { continent: "Africa", n: 7 },
    { continent: "America", n: 11 },
    { continent: "Asia", n: 12 },
    { continent: "Europe", n: 19 },
    { continent: "Oceania", n: 1 },
  ]);
  client.close();
});
