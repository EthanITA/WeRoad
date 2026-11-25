import { defineEventHandler, readValidatedBody } from "h3";
import z from "zod";
import { type SearchResult, withVocabulary } from "../../shared/search.ts";
import { db } from "../utils/db.ts";
import { env } from "../utils/env.ts";
import { findTrips, vocabulary } from "../utils/search.ts";

export default defineEventHandler(async (event): Promise<SearchResult> => {
  const { filter: schema } = withVocabulary(await vocabulary(db));
  const { filter } = await readValidatedBody(event, z.object({ filter: schema }).parse);
  return findTrips({ db, filter, today: env.TODAY });
});
