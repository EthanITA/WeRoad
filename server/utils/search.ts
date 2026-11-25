import { and, asc, desc, eq, exists, gte, inArray, like, lte, or, type SQL, sql } from "drizzle-orm";
import type { NodeSQLiteDatabase } from "drizzle-orm/node-sqlite";
import { QueryBuilder } from "drizzle-orm/sqlite-core";
import { PhysicalRating } from "../../shared/catalog.ts";
import {
  moodFilterScore,
  type RelaxStep,
  type SearchFilter,
  type SearchResult,
  type Trip,
  type Vocabulary,
} from "../../shared/search.ts";
import { itineraryDays, travels, travelTypes } from "../db/schema.ts";
import { bookableTours } from "./bookable-tours.ts";
import { ladder } from "./relax.ts";

export interface Search {
  db: NodeSQLiteDatabase;
  filter: SearchFilter;
  today: string;
}

const mentions = (term: string): SQL | undefined => {
  const pattern = `%${term}%`;
  const inItinerary = new QueryBuilder()
    .select({ day: itineraryDays.day })
    .from(itineraryDays)
    .where(
      and(
        eq(itineraryDays.travelId, travels.id),
        or(like(itineraryDays.title, pattern), like(itineraryDays.highlights, pattern)),
      ),
    );
  return or(
    like(travels.title, pattern),
    like(travels.shortDescription, pattern),
    like(travels.description, pattern),
    exists(inItinerary),
  );
};

const matchTrips = async ({ db, filter, today }: Search): Promise<Trip[]> => {
  const bookable = bookableTours(today);
  const moodScore = {
    party: travels.moodParty,
    relax: travels.moodRelax,
    nature: travels.moodNature,
    culture: travels.moodCulture,
    history: travels.moodHistory,
  };
  const { text, destinations, continents, departure, returnBy, days, maxPriceEur, maxPhysical, moods = [] } = filter;
  const typed = new QueryBuilder()
    .select({ type: travelTypes.type })
    .from(travelTypes)
    .where(and(eq(travelTypes.travelId, travels.id), inArray(travelTypes.type, filter.travelTypes ?? [])));
  const byMood = moods.length ? [desc(sql.join(moods.map(({ mood }) => moodScore[mood]), sql` + `))] : [];
  const rows = await db
    .select({
      trip: {
        id: travels.id,
        title: travels.title,
        url: travels.url,
        destination: travels.destination,
        destinationLabel: travels.destinationLabel,
        continent: travels.continent,
        numberOfDays: travels.numberOfDays,
        ratingValue: travels.ratingValue,
        ratingCount: travels.ratingCount,
      },
      tour: {
        id: bookable.id,
        startingDate: bookable.startingDate,
        endingDate: bookable.endingDate,
        priceEur: bookable.priceEur,
        basePriceEur: bookable.basePriceEur,
        seatsLeft: bookable.seatsLeft,
        salesStatus: bookable.salesStatus,
        isConfirmed: bookable.isConfirmed,
      },
    })
    .from(bookable)
    .innerJoin(travels, eq(travels.id, bookable.travelId))
    .where(
      and(
        ...[...(text ? [text] : []), ...(filter.activities ?? [])].map(mentions),
        or(destinations && inArray(travels.destination, destinations), continents && inArray(travels.continent, continents)),
        departure && gte(bookable.startingDate, departure.from),
        departure && lte(bookable.startingDate, departure.to),
        returnBy ? lte(bookable.endingDate, returnBy) : undefined,
        days?.min ? gte(travels.numberOfDays, days.min) : undefined,
        days?.max ? lte(travels.numberOfDays, days.max) : undefined,
        maxPriceEur ? lte(bookable.priceEur, maxPriceEur) : undefined,
        filter.travelTypes && exists(typed),
        maxPhysical && inArray(travels.physicalRating, PhysicalRating.slice(0, PhysicalRating.indexOf(maxPhysical) + 1)),
        filter.ageBand && eq(bookable.ageBand, filter.ageBand),
        ...moods.filter(({ mode }) => mode === "filter").map(({ mood }) => gte(moodScore[mood], moodFilterScore)),
      ),
    )
    .orderBy(...byMood, asc(bookable.startingDate), asc(bookable.id));
  const trips = new Map<number, Trip>();
  for (const { trip: { ratingValue, ratingCount, ...trip }, tour: { basePriceEur, ...tour } } of rows) {
    const rating = ratingValue && ratingCount ? { value: ratingValue, count: ratingCount } : undefined;
    const found: Trip = trips.get(trip.id) ?? { ...trip, rating, tours: [] };
    found.tours.push(basePriceEur ? { ...tour, basePriceEur } : tour);
    trips.set(trip.id, found);
  }
  return [...trips.values()];
};

export const findTrips = async ({ db, filter, today }: Search): Promise<SearchResult> => {
  const results = await matchTrips({ db, filter, today });
  if (results.length) return { filter, results, relaxed: [] };
  const places = await db.selectDistinct({ destination: travels.destination, continent: travels.continent }).from(travels);
  const continentOf = new Map(places.map(({ destination, continent }) => [destination, continent]));
  const relaxed: RelaxStep[] = [];
  let current = filter;
  for (const rung of ladder) {
    const next = rung(current, continentOf);
    if (!next) continue;
    current = next.filter;
    relaxed.push(next.step);
    const found = await matchTrips({ db, filter: current, today });
    if (found.length) return { filter, results: found, relaxed };
  }
  return { filter, results: [], relaxed };
};

export const vocabulary = async (db: NodeSQLiteDatabase): Promise<Vocabulary> => {
  const destinations = await db.selectDistinct({ destination: travels.destination }).from(travels);
  const types = await db.selectDistinct({ type: travelTypes.type }).from(travelTypes);
  return {
    destinations: destinations.map(({ destination }) => destination),
    travelTypes: types.map(({ type }) => type),
  };
};
