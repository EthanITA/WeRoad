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
