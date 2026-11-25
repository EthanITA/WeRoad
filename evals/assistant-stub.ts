import type { NodeSQLiteDatabase } from "drizzle-orm/node-sqlite";
import { findTrips } from "../server/utils/search.ts";
import type { AssistantTurn } from "../shared/assistant.ts";
import type { SearchFilter } from "../shared/search.ts";
import type { Model, Usage } from "./score.ts";

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export interface AssistantInput {
  db: NodeSQLiteDatabase;
  today: string;
  filter: SearchFilter;
  messages: ChatMessage[];
  model?: Model;
}

// Stands in for assistantTurn in server/utils/assistant.ts until feat/assistant is merged, keeping the filter as it is.
export const assistantTurn = async ({
  db,
  today,
  filter,
}: AssistantInput): Promise<{ turn: AssistantTurn; usage: Usage[] }> => {
  const found = await findTrips({ db, filter, today });
  return { turn: { ...found, parts: [], reply: "" }, usage: [] };
};
