import z from "zod";
import type { SearchPatch, SearchResult } from "./search.ts";

export const ChatMessage = z.object({ role: z.enum(["user", "assistant"]), content: z.string().min(1) });
export type ChatMessage = z.infer<typeof ChatMessage>;

export interface AssistantTools {
  update_search: SearchPatch;
  answer_faq: { id: number; title: string; url: string };
}

export type AssistantPart = { [Tool in keyof AssistantTools]: { tool: Tool } & AssistantTools[Tool] }[keyof AssistantTools];

export interface AssistantTurn extends SearchResult {
  parts: AssistantPart[];
  reply: string;
}

export type AssistantEvent =
  | { type: "part"; part: AssistantPart }
  | { type: "results"; result: SearchResult }
  | { type: "text"; text: string }
  | { type: "done"; turn: AssistantTurn }
  | { type: "failed" };

export const AssistantStream = {
  contentType: "application/x-ndjson",
  encode: (event: AssistantEvent): string => `${JSON.stringify(event)}\n`,
  async *read(body: ReadableStream<Uint8Array>): AsyncGenerator<AssistantEvent> {
    const reader = body.getReader();
    const decoder = new TextDecoder();
    let pending = "";
    for (let chunk = await reader.read(); !chunk.done; chunk = await reader.read()) {
      const lines = `${pending}${decoder.decode(chunk.value, { stream: true })}`.split("\n");
      pending = lines.pop() ?? "";
      for (const line of lines) yield JSON.parse(line);
    }
  },
};
