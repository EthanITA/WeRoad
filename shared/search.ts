import z from "zod";
import { AgeBand, Continent, Mood, PhysicalRating, type SalesStatus } from "./catalog.ts";

export const moodFilterScore = 60;

export const SearchFilter = z.object({
  text: z.string().min(1).optional(),
  destinations: z.array(z.string()).min(1).optional(),
  continents: z.array(z.enum(Continent)).min(1).optional(),
  departure: z.object({ from: z.iso.date(), to: z.iso.date() }).optional(),
  returnBy: z.iso.date().optional(),
  days: z.object({ min: z.int().positive().optional(), max: z.int().positive().optional() }).optional(),
  maxPriceEur: z.int().positive().optional(),
  travelTypes: z.array(z.string()).min(1).optional(),
  activities: z.array(z.string().min(1)).min(1).optional(),
  maxPhysical: z.enum(PhysicalRating).optional(),
  ageBand: z.enum(AgeBand).optional(),
  moods: z.array(z.object({ mood: z.enum(Mood), mode: z.enum(["rank", "filter"]) })).min(1).optional(),
});
export type SearchFilter = z.infer<typeof SearchFilter>;

export const SearchPatch = z.object({ set: SearchFilter, clear: z.array(SearchFilter.keyof()) });
export type SearchPatch = z.infer<typeof SearchPatch>;

export interface Vocabulary {
  destinations: string[];
  travelTypes: string[];
}

export const withVocabulary = ({
  destinations,
  travelTypes,
}: Vocabulary): { filter: z.ZodType<SearchFilter>; patch: z.ZodType<SearchPatch> } => {
  const filter = SearchFilter.extend({
    destinations: z.array(z.enum(destinations)).min(1).optional(),
    travelTypes: z.array(z.enum(travelTypes)).min(1).optional(),
  });
  return { filter, patch: SearchPatch.extend({ set: filter }) };
};

export const applyPatch = (filter: SearchFilter, { set, clear }: SearchPatch): SearchFilter => {
  const kept = { ...filter };
  for (const key of clear) delete kept[key];
  return { ...kept, ...set };
};

export type RelaxStep =
  | { kind: "dates"; days: number }
  | { kind: "budget"; percent: number }
  | { kind: "preferences"; dropped: (keyof SearchFilter)[] }
  | { kind: "moods" }
  | { kind: "destinations" }
  | { kind: "dates-dropped" }
  | { kind: "budget-dropped" }
  | { kind: "place-dropped" };

export interface Tour {
  id: string;
  startingDate: string;
  endingDate: string;
  priceEur: number;
  basePriceEur?: number;
  seatsLeft: number;
  salesStatus: SalesStatus;
  isConfirmed: boolean;
}

export interface Trip {
  id: number;
  title: string;
  url: string;
  destination: string;
  destinationLabel: string;
  continent: Continent;
  numberOfDays: number;
  rating?: { value: number; count: number };
  tours: Tour[];
}

export interface SearchResult {
  filter: SearchFilter;
  results: Trip[];
  relaxed: RelaxStep[];
}
