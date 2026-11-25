import z from "zod";
import type { AssistantTurn } from "../shared/assistant.ts";
import { SearchFilter, type SearchResult } from "../shared/search.ts";
import type { EvalTurn } from "./cases.ts";

export const Model = z.enum(["claude-haiku-5-5", "claude-sonnet-5-5"]);
export type Model = z.infer<typeof Model>;

export interface Usage {
  input_tokens: number;
  output_tokens: number;
  cache_creation_input_tokens: number | null; // external contract
  cache_read_input_tokens: number | null; // external contract
}

export interface TurnScore {
  fields: Partial<Record<keyof SearchFilter, boolean>>;
  exact: boolean;
  shows: boolean;
  faq: boolean;
  firstTrip?: boolean;
  zeroBefore: boolean;
  zeroBeforeExpected: boolean;
  zeroAfter: boolean;
  unbookable: string[];
  strayCards: string[];
}

export interface ScoreInput {
  expected: EvalTurn;
  actual: AssistantTurn;
  bookable: Set<string>;
  find: (filter: SearchFilter) => Promise<SearchResult>;
}

// $ a million tokens under 100k-token prompts and 5-minute writes, platform.claude.com/docs/en/about-claude/pricing
export const costUsd = (model: Model, usage: Usage[]): number => {
  const price = {
    "claude-haiku-5-5": { input: 0.1, output: 0.5, cacheRead: 0.01, cacheWrite: 0.125 },
    "claude-sonnet-5-5": { input: 2, output: 10, cacheRead: 0.1, cacheWrite: 2.5 },
  }[model];
  let usd = 0;
  for (const call of usage) {
    usd +=
      (call.input_tokens * price.input +
        call.output_tokens * price.output +
        (call.cache_read_input_tokens ?? 0) * price.cacheRead +
        (call.cache_creation_input_tokens ?? 0) * price.cacheWrite) /
      1_000_000;
  }
  return usd;
};

const sorted = (value: unknown): unknown => {
  if (Array.isArray(value)) return value.map(sorted).sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)));
  if (!value || typeof value !== "object") return value;
  return Object.fromEntries(
    Object.entries(value)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, field]) => [key, sorted(field)]),
  );
};

export const canonical = (value: unknown): string => JSON.stringify(sorted(value)) ?? "";

const toursOf = ({ results }: SearchResult): Set<string> =>
  new Set(results.flatMap((trip) => trip.tours.map((tour) => tour.id)));

const showsExpected = (shown: Set<string>, { mustShow, mustNotShow }: EvalTurn): boolean =>
  mustShow.every((tour) => shown.has(tour)) && !mustNotShow.some((tour) => shown.has(tour));

export const scoreTurn = async ({ expected, actual, bookable, find }: ScoreInput): Promise<TurnScore> => {
  const shown = toursOf(actual);
  const fields: TurnScore["fields"] = {};
  for (const key of SearchFilter.keyof().options) {
    if (!expected.filter[key] && !actual.filter[key]) continue;
    fields[key] =
      key === "activities"
        ? showsExpected(toursOf(await find({ ...expected.filter, activities: actual.filter.activities })), expected)
        : canonical(expected.filter[key]) === canonical(actual.filter[key]);
  }
  const cited = actual.parts.flatMap((part) => (part.tool === "answer_faq" ? [part.id] : []));
  return {
    fields,
    exact: Object.values(fields).every(Boolean),
    shows: showsExpected(shown, expected),
    faq: cited.every((id) => expected.faq.includes(id)) && !cited.length === !expected.faq.length,
    ...(expected.firstTrip && { firstTrip: actual.results[0]?.id === expected.firstTrip }),
    zeroBefore: actual.relaxed.length > 0,
    zeroBeforeExpected: expected.relaxed.length > 0,
    zeroAfter: !actual.results.length,
    unbookable: [...shown].filter((tour) => !bookable.has(tour)),
    strayCards: [...actual.reply.matchAll(/:tour\{id="?([\w-]+)"?\}/g)].flatMap(([, id]) =>
      id && !shown.has(id) ? [id] : [],
    ),
  };
};
