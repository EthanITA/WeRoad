import type { Continent } from "../../shared/catalog.ts";
import type { RelaxStep, SearchFilter } from "../../shared/search.ts";

interface Relaxed {
  filter: SearchFilter;
  step: RelaxStep;
}

type Rung = (filter: SearchFilter, continentOf: Map<string, Continent>) => Relaxed | undefined;

const shift = (date: string, days: number): string => {
  const shifted = new Date(date);
  shifted.setUTCDate(shifted.getUTCDate() + days);
  return shifted.toISOString().slice(0, 10);
};

const widenDates: Rung = ({ departure, returnBy, ...filter }) => {
  if (!departure && !returnBy) return undefined;
  const days = 7;
  return {
    filter: {
      ...filter,
      departure: departure && { from: shift(departure.from, -days), to: shift(departure.to, days) },
      returnBy: returnBy && shift(returnBy, days),
    },
    step: { kind: "dates", days },
  };
};

const raiseBudget: Rung = (filter) => {
  if (!filter.maxPriceEur) return undefined;
  const percent = 20;
  return {
    filter: { ...filter, maxPriceEur: Math.round(filter.maxPriceEur * (1 + percent / 100)) },
    step: { kind: "budget", percent },
  };
};

const dropPreferences: Rung = (filter) => {
  const dropped = (["text", "activities", "travelTypes", "days", "maxPhysical"] as const).filter((key) => filter[key]);
  if (!dropped.length) return undefined;
  const kept = { ...filter };
  for (const key of dropped) delete kept[key];
  return { filter: kept, step: { kind: "preferences", dropped } };
};

const rankMoods: Rung = ({ moods, ...filter }) => {
  if (!moods?.some(({ mode }) => mode === "filter")) return undefined;
  return { filter: { ...filter, moods: moods.map(({ mood }) => ({ mood, mode: "rank" })) }, step: { kind: "moods" } };
};

const widenDestinations: Rung = ({ destinations, continents = [], ...filter }, continentOf) => {
  if (!destinations) return undefined;
  const widened = new Set([...continents, ...destinations.flatMap((destination) => continentOf.get(destination) ?? [])]);
  return { filter: { ...filter, continents: [...widened] }, step: { kind: "destinations" } };
};

const dropDates: Rung = ({ departure, returnBy, ...filter }) => {
  if (!departure && !returnBy) return undefined;
  return { filter, step: { kind: "dates-dropped" } };
};

const dropBudget: Rung = ({ maxPriceEur, ...filter }) => {
  if (!maxPriceEur) return undefined;
  return { filter, step: { kind: "budget-dropped" } };
};

const dropPlace: Rung = ({ destinations, continents, ...filter }) => {
  if (!destinations && !continents) return undefined;
  return { filter, step: { kind: "place-dropped" } };
};

export const ladder: Rung[] = [
  widenDates,
  raiseBudget,
  dropPreferences,
  rankMoods,
  widenDestinations,
  dropDates,
  dropBudget,
  dropPlace,
];
