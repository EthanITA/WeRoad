import { index, integer, primaryKey, real, sqliteTable, text } from "drizzle-orm/sqlite-core";

const SalesStatus = [
  "PLANNED",
  "ALMOST_CONFIRMED",
  "CONFIRMED",
  "ALMOST_FULL",
  "WAITING_LIST",
  "SOLD_OUT",
  "NOT_AVAILABLE",
] as const;

const Continent = ["Africa", "America", "Asia", "Europe", "Oceania"] as const;

export const travels = sqliteTable("travels", {
  id: integer().primaryKey(),
  slug: text().notNull().unique(),
  url: text().notNull(),
  title: text().notNull(),
  destination: text().notNull(),
  continent: text({ enum: Continent }).notNull(),
  destinationLabel: text().notNull(),
  numberOfDays: integer().notNull(),
  startingPlace: text().notNull(),
  endingPlace: text().notNull(),
  arrivalAirportCode: text().notNull(),
  arrivalAirportCity: text().notNull(),
  travelStyle: text().notNull(),
  physicalRating: text({ enum: ["LOW", "MEDIUM", "HIGH"] }).notNull(),
  moodParty: integer().notNull(),
  moodRelax: integer().notNull(),
  moodNature: integer().notNull(),
  moodCulture: integer().notNull(),
  moodHistory: integer().notNull(),
  shortDescription: text(),
  description: text().notNull(),
  ratingValue: real(),
  ratingCount: integer(),
});

export const travelTypes = sqliteTable(
  "travel_types",
  {
    travelId: integer()
      .notNull()
      .references(() => travels.id),
    type: text().notNull(),
  },
  (table) => [primaryKey({ columns: [table.travelId, table.type] })],
);

export const itineraryDays = sqliteTable(
  "itinerary_days",
  {
    travelId: integer()
      .notNull()
      .references(() => travels.id),
    day: integer().notNull(),
    title: text().notNull(),
    nights: text(),
    highlights: text({ mode: "json" }).$type<string[]>().notNull(),
  },
  (table) => [primaryKey({ columns: [table.travelId, table.day] })],
);

export const tours = sqliteTable(
  "tours",
  {
    id: text().primaryKey(),
    travelId: integer()
      .notNull()
      .references(() => travels.id),
    startingDate: text().notNull(),
    endingDate: text().notNull(),
    priceEur: integer().notNull(),
    basePriceEur: integer(),
    salesStatus: text({ enum: SalesStatus }).notNull(),
    isConfirmed: integer({ mode: "boolean" }).notNull(),
    maxPax: integer().notNull(),
    seatsLeft: integer().notNull(),
    paxBooked: integer().notNull(),
    privateRoomBookable: integer({ mode: "boolean" }).notNull(),
    isWomenOnly: integer({ mode: "boolean" }).notNull(),
    ageBand: text({ enum: ["18-25", "25-35", "25-49"] }).notNull(),
  },
  (table) => [index("tours_travel_id").on(table.travelId)],
);

export const faqs = sqliteTable("faqs", {
  id: integer().primaryKey(),
  scope: text({ enum: ["general", "destination"] }).notNull(),
  destination: text(),
  title: text().notNull(),
  body: text().notNull(),
  url: text().notNull(),
});
