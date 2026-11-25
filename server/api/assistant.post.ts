import { defineEventHandler, readValidatedBody } from "h3";
import z from "zod";
import { type AssistantTurn, ChatMessage } from "../../shared/assistant.ts";
import { withVocabulary } from "../../shared/search.ts";
import { assistantTurn } from "../utils/assistant.ts";
import { db } from "../utils/db.ts";
import { env } from "../utils/env.ts";
import { vocabulary } from "../utils/search.ts";

export default defineEventHandler(async (event): Promise<AssistantTurn> => {
  const { filter: schema } = withVocabulary(await vocabulary(db));
  const body = z.object({ filter: schema, messages: z.array(ChatMessage).min(1) });
  const { filter, messages } = await readValidatedBody(event, body.parse);
  const { turn } = await assistantTurn({ db, today: env.TODAY, filter, messages });
  return turn;
});
