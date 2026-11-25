import { DatabaseSync } from "node:sqlite";
import { drizzle } from "drizzle-orm/node-sqlite";
import { afterAll, expect, it } from "vitest";
import type { SearchFilter, SearchResult } from "../../shared/search.ts";
import { migrate } from "../db/migrate.ts";
import { findTrips } from "./search.ts";

const client = new DatabaseSync(":memory:");
await migrate(client);
const db = drizzle({ client });
const find = (filter: SearchFilter): Promise<SearchResult> => findTrips({ db, filter, today: "2026-10-16" });
afterAll(() => client.close());

it("widens the README's 19 to 24 October by a week and stops at the first rung with trips", async () => {
  const { relaxed, results } = await find({ departure: { from: "2026-10-19", to: "2026-10-24" }, returnBy: "2026-10-24" });
  expect(relaxed).toEqual([{ kind: "dates", days: 7 }]);
  expect(results.flatMap(({ tours }) => tours.map(({ id }) => id))).toEqual(["12-1", "9-1", "21-1", "17-1", "3-2"]);
});

it("sends the old price of a discounted departure and the rating of a rated trip", async () => {
  const { results } = await find({ destinations: ["Greece", "Slovenia"] });
  const cards = results.map(({ id, rating, tours }) => ({
    id,
    rating,
    oldPrices: tours.flatMap(({ id, basePriceEur }) => (basePriceEur ? [`${id} ${basePriceEur}`] : [])),
  }));
  expect(cards).toEqual([
    { id: 12, rating: { value: 5, count: 26 }, oldPrices: ["12-1 349"] },
    { id: 42, rating: undefined, oldPrices: ["42-9 849"] },
  ]);
});

it("filters on an explicit mood at 60 and only ranks on a plain one", async () => {
  const only = await find({ moods: [{ mood: "party", mode: "filter" }] });
  const ranked = await find({ moods: [{ mood: "party", mode: "rank" }] });
  expect(only.results.map(({ id }) => id)).toEqual([27, 21, 46, 35, 5]);
  expect(ranked.results).toHaveLength(50);
  expect(ranked.results.slice(0, 5)).toEqual(only.results);
});

it("turns a mood filter back into ranking after the details and before the destination", async () => {
  const { relaxed, results } = await find({
    destinations: ["Japan"],
    travelTypes: ["Safari"],
    moods: [{ mood: "party", mode: "filter" }],
  });
  expect(relaxed).toEqual([{ kind: "preferences", dropped: ["travelTypes"] }, { kind: "moods" }]);
  expect(results.map(({ destination }) => destination)).toEqual(["Japan"]);
});

it("finds an activity in the itinerary highlights", async () => {
  const { results } = await find({ activities: ["cooking class"] });
  expect(results.map(({ id }) => id)).toEqual([19, 13, 15]);
});

it("drops the budget once raising it finds nothing", async () => {
  const { relaxed, results } = await find({ maxPriceEur: 100 });
  expect(relaxed).toEqual([{ kind: "budget", percent: 20 }, { kind: "budget-dropped" }]);
  expect(results).toHaveLength(50);
});

it("drops the place last and keeps the age band", async () => {
  const youngest = await find({ ageBand: "18-25" });
  const oceania = await find({ continents: ["Oceania"], ageBand: "18-25" });
  const australia = await find({ destinations: ["Australia"], ageBand: "18-25", maxPriceEur: 100 });
  expect(oceania.relaxed).toEqual([{ kind: "place-dropped" }]);
  expect(australia.relaxed).toEqual([
    { kind: "budget", percent: 20 },
    { kind: "destinations" },
    { kind: "budget-dropped" },
    { kind: "place-dropped" },
  ]);
  expect(youngest.results.length).toBeGreaterThan(0);
  expect(oceania.results).toEqual(youngest.results);
  expect(australia.results).toEqual(youngest.results);
});
