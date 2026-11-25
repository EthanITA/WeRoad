import { moodFilterScore, type SearchFilter } from "#shared/search"

export interface Chip {
  key: keyof SearchFilter
  label: string
  mode?: "rank" | "filter"
}

const FIELDS: Record<keyof SearchFilter, string> = {
  text: "text",
  destinations: "destinations",
  continents: "continents",
  departure: "departure dates",
  returnBy: "return date",
  days: "trip length",
  maxPriceEur: "budget",
  travelTypes: "travel types",
  activities: "activities",
  maxPhysical: "effort",
  ageBand: "age band",
  moods: "moods",
}

const list = (key: keyof SearchFilter, label: string): Chip[] => [{ key, label }]

const LABELS: Record<keyof SearchFilter, (filter: SearchFilter) => Chip[]> = {
  text: ({ text }) => (text ? list("text", `“${text}”`) : []),
  destinations: ({ destinations = [] }) => destinations.map((label) => ({ key: "destinations", label })),
  continents: ({ continents = [] }) => continents.map((label) => ({ key: "continents", label })),
  departure: ({ departure }) =>
    departure ? list("departure", `leaves ${Format.range(departure.from, departure.to)}`) : [],
  returnBy: ({ returnBy }) => (returnBy ? list("returnBy", `back by ${Format.day(returnBy)}`) : []),
  days: ({ days }) => {
    if (!days) return []
    const { min, max } = days
    if (min && max) return list("days", `${min} to ${max} days`)
    return list("days", min ? `${min}+ days` : `up to ${max} days`)
  },
  maxPriceEur: ({ maxPriceEur }) => (maxPriceEur ? list("maxPriceEur", `under ${Format.price(maxPriceEur)}`) : []),
  travelTypes: ({ travelTypes = [] }) => travelTypes.map((label) => ({ key: "travelTypes", label })),
  activities: ({ activities = [] }) => activities.map((label) => ({ key: "activities", label })),
  maxPhysical: ({ maxPhysical }) =>
    maxPhysical ? list("maxPhysical", `effort up to ${maxPhysical.toLowerCase()}`) : [],
  ageBand: ({ ageBand }) => (ageBand ? list("ageBand", `ages ${ageBand}`) : []),
  moods: ({ moods = [] }) =>
    moods.map(({ mood, mode }) => ({
      key: "moods",
      mode,
      label: mode === "filter" ? `only ${mood}, ${moodFilterScore}+` : `ranked by ${mood}`,
    })),
}

const of = (filter: SearchFilter): Chip[] => Object.values(LABELS).flatMap((label) => label(filter))

const cleared = (keys: (keyof SearchFilter)[]): Chip[] => keys.map((key) => ({ key, label: FIELDS[key] }))

const named = (keys: (keyof SearchFilter)[]): string => keys.map((key) => FIELDS[key]).join(", ")

export const Chips = { cleared, named, of }
