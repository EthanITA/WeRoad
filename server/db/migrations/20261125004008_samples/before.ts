import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { DatabaseSync, SQLInputValue } from "node:sqlite";
import z from "zod";

const Continent = z.enum(["Africa", "America", "Asia", "Europe", "Oceania"]);

const tour = z.object({
  id: z.string(),
  startingDate: z.iso.date(),
  endingDate: z.iso.date(),
  priceEur: z.int(),
  basePriceEur: z.int().nullable(),
  salesStatus: z.enum([
    "PLANNED",
    "ALMOST_CONFIRMED",
    "CONFIRMED",
    "ALMOST_FULL",
    "WAITING_LIST",
    "SOLD_OUT",
    "NOT_AVAILABLE",
  ]),
  isConfirmed: z.boolean(),
  maxPax: z.int(),
  seatsLeft: z.int(),
  paxBooked: z.int(),
  privateRoomBookable: z.boolean(),
  isWomenOnly: z.boolean(),
  ageBand: z.enum(["18-25", "25-35", "25-49"]),
});

const travel = z.object({
  id: z.int(),
  slug: z.string(),
  url: z.url(),
  title: z.string(),
  destination: z.string(),
  continent: Continent.nullable(),
  destinationLabel: z.string(),
  numberOfDays: z.int(),
  startingPlace: z.string(),
  endingPlace: z.string(),
  arrivalAirport: z.object({ code: z.string(), city: z.string() }),
  travelStyle: z.string(),
  travelTypes: z.array(z.string()),
  moods: z.object({ party: z.int(), relax: z.int(), nature: z.int(), culture: z.int(), history: z.int() }),
  physicalRating: z.enum(["LOW", "MEDIUM", "HIGH"]),
  shortDescription: z.string().nullable(),
  description: z.string(),
  rating: z.object({ value: z.number(), count: z.int() }).nullable(),
  itinerary: z.array(
    z.object({ day: z.int(), title: z.string(), nights: z.string().nullable(), highlights: z.array(z.string()) }),
  ),
  tours: z.array(tour),
});

const faq = z.object({
  id: z.int(),
  scope: z.enum(["general", "destination"]),
  destination: z.string().nullable(),
  title: z.string(),
  body: z.string(),
  url: z.url(),
});

type Travel = z.infer<typeof travel>;
type Row = Record<string, SQLInputValue>;

// The export leaves continent empty on 15 trips, so "Asia" would miss Bali without this fill.
const continentOf = ({ continent, destination }: Travel): z.infer<typeof Continent> => {
  const filled: Partial<Record<string, z.infer<typeof Continent>>> = {
    "Dominican Republic": "America",
    "Puerto Rico": "America",
    Denmark: "Europe",
    Egypt: "Africa",
    Iceland: "Europe",
    Indonesia: "Asia",
    Latvia: "Europe",
    Madagascar: "Africa",
    Morocco: "Africa",
    Philippines: "Asia",
    Sweden: "Europe",
    Thailand: "Asia",
    Tunisia: "Africa",
    Turkey: "Europe",
    Vietnam: "Asia",
  };
  const found = continent ?? filled[destination];
  if (!found) throw new Error(`No continent for ${destination}`);
  return found;
};

const travelRow = (travel: Travel): Row => {
  const { arrivalAirport, moods, rating, travelTypes, itinerary, tours, ...fields } = travel;
  return {
    ...fields,
    continent: continentOf(travel),
    arrivalAirportCode: arrivalAirport.code,
    arrivalAirportCity: arrivalAirport.city,
    moodParty: moods.party,
    moodRelax: moods.relax,
    moodNature: moods.nature,
    moodCulture: moods.culture,
    moodHistory: moods.history,
    ratingValue: rating?.value ?? null, // external contract
    ratingCount: rating?.count ?? null, // external contract
  };
};

const insert = (client: DatabaseSync, table: string, rows: Row[]): void => {
  const [first] = rows;
  if (!first) return;
  const columns = Object.keys(first);
  const statement = client.prepare(
    `INSERT INTO ${table} (${columns.join(", ")}) VALUES (${columns.map((column) => `:${column}`).join(", ")})`,
  );
  for (const row of rows) statement.run(row);
};

const loadSamples = (client: DatabaseSync): void => {
  const { SAMPLES_DIR } = z.object({ SAMPLES_DIR: z.string().default("samples") }).parse(process.env);
  const read = (file: string): unknown => JSON.parse(readFileSync(join(SAMPLES_DIR, file), "utf8"));
  const { travels } = z.object({ travels: z.array(travel) }).parse(read("trips.json"));
  const { faqs } = z.object({ faqs: z.array(faq) }).parse(read("faqs.json"));
  insert(client, "travels", travels.map(travelRow));
  insert(
    client,
    "travel_types",
    travels.flatMap(({ id, travelTypes }) => travelTypes.map((type) => ({ travelId: id, type }))),
  );
  insert(
    client,
    "itinerary_days",
    travels.flatMap(({ id, itinerary }) =>
      itinerary.map((day) => ({ ...day, travelId: id, highlights: JSON.stringify(day.highlights) })),
    ),
  );
  insert(
    client,
    "tours",
    travels.flatMap(({ id, tours }) =>
      tours.map((tour) => ({
        ...tour,
        travelId: id,
        isConfirmed: Number(tour.isConfirmed),
        privateRoomBookable: Number(tour.privateRoomBookable),
        isWomenOnly: Number(tour.isWomenOnly),
      })),
    ),
  );
  insert(client, "faqs", faqs);
};

export default loadSamples;
