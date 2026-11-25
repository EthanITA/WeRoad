import { and, gt, gte, inArray } from "drizzle-orm";
import { QueryBuilder, type SubqueryWithSelection } from "drizzle-orm/sqlite-core";
import { tours } from "../db/schema.ts";

type BookableTours = SubqueryWithSelection<typeof tours._.columns, "bookable_tours">;

export const bookableTours = (today: string): BookableTours =>
  new QueryBuilder()
    .select()
    .from(tours)
    .where(
      and(
        inArray(tours.salesStatus, ["PLANNED", "ALMOST_CONFIRMED", "CONFIRMED", "ALMOST_FULL"]),
        gt(tours.seatsLeft, 0),
        gte(tours.startingDate, today),
      ),
    )
    .as("bookable_tours");
