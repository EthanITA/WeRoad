export const Continent = ["Africa", "America", "Asia", "Europe", "Oceania"] as const;
export type Continent = (typeof Continent)[number];

export const SalesStatus = [
  "PLANNED",
  "ALMOST_CONFIRMED",
  "CONFIRMED",
  "ALMOST_FULL",
  "WAITING_LIST",
  "SOLD_OUT",
  "NOT_AVAILABLE",
] as const;
export type SalesStatus = (typeof SalesStatus)[number];

export const PhysicalRating = ["LOW", "MEDIUM", "HIGH"] as const;
export type PhysicalRating = (typeof PhysicalRating)[number];

export const AgeBand = ["18-25", "25-35", "25-49"] as const;
export type AgeBand = (typeof AgeBand)[number];

export const Mood = ["party", "relax", "nature", "culture", "history"] as const;
export type Mood = (typeof Mood)[number];
