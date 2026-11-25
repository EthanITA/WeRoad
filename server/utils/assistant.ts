import Anthropic from "@anthropic-ai/sdk";
import { asc } from "drizzle-orm";
import type { NodeSQLiteDatabase } from "drizzle-orm/node-sqlite";
import z from "zod";
import type { AssistantEvent, AssistantPart, AssistantTurn, ChatMessage } from "../../shared/assistant.ts";
import { applyPatch, type SearchFilter, type SearchResult, withVocabulary } from "../../shared/search.ts";
import { faqs } from "../db/schema.ts";
import { faqContext, instructions } from "./prompt.ts";
import { findTrips, vocabulary } from "./search.ts";

export interface AssistantInput {
  db: NodeSQLiteDatabase;
  today: string;
  filter: SearchFilter;
  messages: ChatMessage[];
  model?: Anthropic.Model;
  emit?: (event: AssistantEvent) => void;
}

export interface AssistantRun {
  turn: AssistantTurn;
  usage: Anthropic.Usage[];
}

type ToolOutcome = Pick<Anthropic.ToolResultBlockParam, "content" | "is_error">;

// The model reads the schema, and format: date says in one word what the date regex says.
const inputSchema = (schema: z.ZodType): Anthropic.Tool.InputSchema => ({
  ...z.toJSONSchema(schema, {
    override: ({ jsonSchema }) => {
      if (jsonSchema.format) delete jsonSchema.pattern;
    },
  }),
  type: "object",
});

// Titles, prices and dates stay out, so the reply can only show a trip through its tour node.
const summary = ({ filter, results, relaxed }: SearchResult): string =>
  JSON.stringify({
    filter,
    relaxed,
    trips: results.length,
    first: results.slice(0, 6).map(({ destination, tours }) => ({
      destination,
      tours: tours.slice(0, 3).map(({ id }) => id),
    })),
  });

export const assistantTurn = async ({
  db,
  today,
  filter,
  messages,
  model = "claude-haiku-5-5",
  emit = (): void => {},
}: AssistantInput): Promise<AssistantRun> => {
  const client = new Anthropic();
  const { patch } = withVocabulary(await vocabulary(db));
  const articles = await db.select().from(faqs).orderBy(asc(faqs.id));
  const answer = z.object({ id: z.literal(articles.map(({ id }) => id)) });
  const tools: Anthropic.Tool[] = [
    {
      name: "update_search",
      description:
        "Change the search the page shows. set holds the fields that change and clear the fields to remove, and every other field stays. Returns the filter after the change, the relax steps when nothing matched exactly, the number of trips, and the destination and tour ids of the first ones.",
      input_schema: inputSchema(patch),
    },
    {
      name: "answer_faq",
      description: "Show one FAQ article on the page, by its id, when that article answers the user's question.",
      input_schema: inputSchema(answer),
    },
  ];
  const system: Anthropic.TextBlockParam[] = [
    { type: "text", text: instructions },
    { type: "text", text: faqContext(articles), cache_control: { type: "ephemeral" } },
    { type: "text", text: `Today is ${today}.` },
  ];
  const conversation: Anthropic.MessageParam[] = [
    ...messages,
    { role: "system", content: `The current search is ${JSON.stringify(filter)}.` },
  ];
  const parts: AssistantPart[] = [];
  const usage: Anthropic.Usage[] = [];
  let current = filter;
  let found: SearchResult | undefined;
  let reply = "";
  let held = "";

  const updateSearch = async (input: unknown): Promise<ToolOutcome> => {
    const parsed = patch.safeParse(input);
    if (!parsed.success) return { content: z.prettifyError(parsed.error), is_error: true };
    current = applyPatch(current, parsed.data);
    found = await findTrips({ db, filter: current, today });
    const part: AssistantPart = { tool: "update_search", ...parsed.data };
    parts.push(part);
    emit({ type: "part", part });
    emit({ type: "results", result: found });
    return { content: summary(found) };
  };

  const answerFaq = async (input: unknown): Promise<ToolOutcome> => {
    const parsed = answer.safeParse(input);
    const article = parsed.success && articles.find(({ id }) => id === parsed.data.id);
    if (!article) return { content: `No FAQ has the id in ${JSON.stringify(input)}.`, is_error: true };
    const part: AssistantPart = { tool: "answer_faq", id: article.id, title: article.title, url: article.url };
    parts.push(part);
    emit({ type: "part", part });
    return { content: article.title };
  };

  const send = (text: string): void => {
    reply += text;
    emit({ type: "text", text });
  };

  // A tail that could still become a :tour node waits for its brace, so the page never shows half a node.
  const write = (text: string): void => {
    const pending = held + text;
    const cut = pending.search(/:[a-z]*(\{[^}]*)?$/);
    held = cut < 0 ? "" : pending.slice(cut);
    const ready = cut < 0 ? pending : pending.slice(0, cut);
    if (ready) send(ready);
  };

  const flush = (): void => {
    const rest = held;
    held = "";
    if (rest) send(rest);
  };

  const respond = async (round: number): Promise<void> => {
    const stream = client.messages.stream({
      model,
      max_tokens: 4096,
      output_config: { effort: "low" },
      system,
      tools,
      tool_choice: round < 3 ? { type: "auto" } : { type: "none" },
      messages: conversation,
    });
    for await (const event of stream) {
      if (event.type === "content_block_start" && event.content_block.type === "text" && reply) write("\n\n");
      if (event.type === "content_block_delta" && event.delta.type === "text_delta") write(event.delta.text);
      if (event.type === "content_block_stop") flush();
    }
    const response = await stream.finalMessage();
    usage.push(response.usage);
    if (response.stop_reason !== "tool_use") return;
    const results: Anthropic.ToolResultBlockParam[] = [];
    for (const block of response.content) {
      if (block.type !== "tool_use") continue;
      const outcome = await (block.name === "update_search" ? updateSearch : answerFaq)(block.input);
      results.push({ type: "tool_result", tool_use_id: block.id, ...outcome });
    }
    conversation.push({ role: "assistant", content: response.content }, { role: "user", content: results });
    return respond(round + 1);
  };

  await respond(1);
  const result = found ?? (await findTrips({ db, filter, today }));
  return { turn: { ...result, parts, reply }, usage };
};
