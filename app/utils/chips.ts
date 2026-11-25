import { moodFilterScore, type SearchFilter } from "#shared/search"

export interface Chip {
  id: string
  key: keyof SearchFilter
  label: string
  value?: string
  mode?: "rank" | "filter"
}

type Draft = Omit<Chip, "id">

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

const one = (key: keyof SearchFilter, label: string): Draft[] => [{ key, label }]

const each = (key: keyof SearchFilter, values: readonly string[] = []): Draft[] =>
  values.map((value) => ({ key, label: value, value }))

const LABELS: Record<keyof SearchFilter, (filter: SearchFilter) => Draft[]> = {
  text: ({ text }) => (text ? one("text", `“${text}”`) : []),
  destinations: ({ destinations }) => each("destinations", destinations),
  continents: ({ continents }) => each("continents", continents),
  departure: ({ departure }) =>
    departure ? one("departure", `leaves ${Format.range(departure.from, departure.to)}`) : [],
  returnBy: ({ returnBy }) => (returnBy ? one("returnBy", `back by ${Format.day(returnBy)}`) : []),
  days: ({ days }) => {
    if (!days) return []
    const { min, max } = days
    if (min && max) return one("days", `${min} to ${max} days`)
    return one("days", min ? `${min}+ days` : `up to ${max} days`)
  },
  maxPriceEur: ({ maxPriceEur }) => (maxPriceEur ? one("maxPriceEur", `under ${Format.price(maxPriceEur)}`) : []),
  travelTypes: ({ travelTypes }) => each("travelTypes", travelTypes),
  activities: ({ activities }) => each("activities", activities),
  maxPhysical: ({ maxPhysical }) =>
    maxPhysical ? one("maxPhysical", `effort up to ${maxPhysical.toLowerCase()}`) : [],
  ageBand: ({ ageBand }) => (ageBand ? one("ageBand", `ages ${ageBand}`) : []),
  moods: ({ moods = [] }) =>
    moods.map(({ mood, mode }) => ({
      key: "moods",
      mode,
      value: mood,
      label: mode === "filter" ? `only ${mood}, ${moodFilterScore}+` : `ranked by ${mood}`,
    })),
}

const kept = <T>(list: T[] = [], value?: string, name: (item: T) => string = String): T[] | undefined => {
  const rest = list.filter((item) => name(item) !== value)
  return rest.length ? rest : undefined
}

const REMOVE: Record<keyof SearchFilter, (filter: SearchFilter, value?: string) => SearchFilter> = {
  text: ({ text, ...rest }) => rest,
  destinations: ({ destinations, ...rest }, value) => ({ ...rest, destinations: kept(destinations, value) }),
  continents: ({ continents, ...rest }, value) => ({ ...rest, continents: kept(continents, value) }),
  departure: ({ departure, returnBy, ...rest }) => rest,
  returnBy: ({ returnBy, ...rest }) => rest,
  days: ({ days, ...rest }) => rest,
  maxPriceEur: ({ maxPriceEur, ...rest }) => rest,
  travelTypes: ({ travelTypes, ...rest }, value) => ({ ...rest, travelTypes: kept(travelTypes, value) }),
  activities: ({ activities, ...rest }, value) => ({ ...rest, activities: kept(activities, value) }),
  maxPhysical: ({ maxPhysical, ...rest }) => rest,
  ageBand: ({ ageBand, ...rest }) => rest,
  moods: ({ moods, ...rest }, value) => ({ ...rest, moods: kept(moods, value, ({ mood }) => mood) }),
}

const of = (filter: SearchFilter): Chip[] =>
  Object.values(LABELS)
    .flatMap((label) => label(filter))
    .map((chip) => ({ ...chip, id: `${chip.key}:${chip.value ?? ""}` }))

const cleared = (keys: (keyof SearchFilter)[]): Chip[] =>
  keys.map((key) => ({ id: `cleared:${key}`, key, label: FIELDS[key] }))

const named = (keys: (keyof SearchFilter)[]): string => keys.map((key) => FIELDS[key]).join(", ")

const remove = (filter: SearchFilter, { key, value }: Chip): SearchFilter => REMOVE[key](filter, value)

export const Chips = { cleared, named, of, remove }
