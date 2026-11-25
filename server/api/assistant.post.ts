import { defineEventHandler, readValidatedBody, setResponseHeader } from "h3";
import z from "zod";
import { type AssistantEvent, AssistantStream, ChatMessage } from "../../shared/assistant.ts";
import { withVocabulary } from "../../shared/search.ts";
import { assistantTurn } from "../utils/assistant.ts";
import { db } from "../utils/db.ts";
import { env } from "../utils/env.ts";
import { vocabulary } from "../utils/search.ts";

export default defineEventHandler(async (event): Promise<ReadableStream<Uint8Array>> => {
  const { filter: schema } = withVocabulary(await vocabulary(db));
  const body = z.object({ filter: schema, messages: z.array(ChatMessage).min(1) });
  const { filter, messages } = await readValidatedBody(event, body.parse);
  setResponseHeader(event, "content-type", AssistantStream.contentType);
  const encoder = new TextEncoder();
  return new ReadableStream({
    start: async (controller) => {
      const emit = (next: AssistantEvent): void => controller.enqueue(encoder.encode(AssistantStream.encode(next)));
      const run = await assistantTurn({ db, today: env.TODAY, filter, messages, emit }).catch((error: unknown) => {
        console.error("assistant turn failed", error);
      });
      emit(run ? { type: "done", turn: run.turn } : { type: "failed" });
      controller.close();
    },
  });
});
