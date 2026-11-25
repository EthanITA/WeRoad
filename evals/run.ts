import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { parseArgs } from "node:util";
import { drizzle } from "drizzle-orm/node-sqlite";
import z from "zod";
import { migrate } from "../server/db/migrate.ts";
import { assistantTurn } from "../server/utils/assistant.ts";
import { bookableTours } from "../server/utils/bookable-tours.ts";
import { findTrips } from "../server/utils/search.ts";
import type { ChatMessage } from "../shared/assistant.ts";
import { type EvalCase, loadCases } from "./cases.ts";
import { type RunError, renderReport, type State, type TurnRow } from "./report.ts";
import { costUsd, Model, scoreTurn } from "./score.ts";

interface Conversation {
  rows: TurnRow[];
  error?: RunError;
}

const states: State[] = ["own", "reset"];

const { values } = parseArgs({
  options: {
    runs: { type: "string" },
    concurrency: { type: "string" },
    model: { type: "string" },
    case: { type: "string", multiple: true },
  },
});
const options = z
  .object({
    runs: z.coerce.number().int().positive().default(3),
    concurrency: z.coerce.number().int().positive().default(4),
    model: Model.default("claude-haiku-5-5"),
    case: z.array(z.string()).default([]),
  })
  .parse(values);

const cases = loadCases().filter(({ id }) => !options.case.length || options.case.includes(id));
if (!cases.length) throw new Error(`No case is called ${options.case.join(" or ")}`);

const client = new DatabaseSync(":memory:");
await migrate(client);
const db = drizzle({ client });
const bookableOn = new Map<string, Set<string>>();
for (const today of new Set(cases.map((evalCase) => evalCase.today))) {
  const bookable = bookableTours(today);
  bookableOn.set(today, new Set((await db.select({ id: bookable.id }).from(bookable)).map(({ id }) => id)));
}

const converse = async ({ id, today, start, turns }: EvalCase, state: State, run: number): Promise<Conversation> => {
  const rows: TurnRow[] = [];
  const messages: ChatMessage[] = [];
  let filter = start;
  for (const [index, expected] of turns.entries()) {
    messages.push({ role: "user", content: expected.user });
    const started = performance.now();
    const answer = await assistantTurn({ db, today, filter, messages, model: options.model }).catch(
      (error: unknown) => new Error(`${id} turn ${index + 1} run ${run}: ${error}`),
    );
    const ms = performance.now() - started;
    if (answer instanceof Error) return { rows, error: { state, message: answer.message } };
    const { turn, usage } = answer;
    messages.push({ role: "assistant", content: turn.reply });
    filter = state === "own" ? turn.filter : expected.filter;
    const score = await scoreTurn({
      expected,
      actual: turn,
      bookable: bookableOn.get(today) ?? new Set(),
      find: (candidate) => findTrips({ db, filter: candidate, today }),
    });
    const usd = costUsd(options.model, usage);
    const { filter: actual, reply } = turn;
    rows.push({ state, case: id, turn: index + 1, run, filter: actual, reply, ms, usd, calls: usage.length, ...score });
  }
  return { rows };
};

const jobs = cases.flatMap((evalCase) =>
  states.flatMap((state) => Array.from({ length: options.runs }, (_, run) => () => converse(evalCase, state, run + 1))),
);
const conversations: Conversation[] = [];
let next = 0;
const worker = async (): Promise<void> => {
  for (let job = jobs[next++]; job; job = jobs[next++]) conversations.push(await job());
};
const startedAt = new Date().toISOString().slice(0, 19);
await Promise.all(Array.from({ length: options.concurrency }, worker));
client.close();

const rows = conversations
  .flatMap((conversation) => conversation.rows)
  .sort((a, b) => a.state.localeCompare(b.state) || a.case.localeCompare(b.case) || a.turn - b.turn || a.run - b.run);
const errors = conversations.flatMap(({ error }) => (error ? [error] : []));
const markdown = renderReport({ model: options.model, runs: options.runs, startedAt, rows, errors });
const folder = join(import.meta.dirname, "reports");
const name = `${startedAt.replaceAll(":", "-")}-${options.model}`;
mkdirSync(folder, { recursive: true });
writeFileSync(join(folder, `${name}.md`), markdown);
writeFileSync(join(folder, `${name}.json`), `${JSON.stringify({ ...options, startedAt, rows, errors }, null, 2)}\n`);
console.log(markdown);
console.log(`Wrote evals/reports/${name}.md and .json`);
if (errors.length || rows.some((row) => row.unbookable.length)) process.exitCode = 1;
