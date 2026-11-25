import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import z from "zod";
import { type RelaxStep as Step, SearchFilter } from "../shared/search.ts";

const Filter = SearchFilter.strict();

const RelaxStep = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("dates"), days: z.int() }),
  z.strictObject({ kind: z.literal("budget"), percent: z.int() }),
  z.strictObject({ kind: z.literal("preferences"), dropped: z.array(SearchFilter.keyof()) }),
  z.strictObject({ kind: z.literal("moods") }),
  z.strictObject({ kind: z.literal("destinations") }),
  z.strictObject({ kind: z.literal("dates-dropped") }),
  z.strictObject({ kind: z.literal("budget-dropped") }),
  z.strictObject({ kind: z.literal("place-dropped") }),
]) satisfies z.ZodType<Step>;

const EvalTurn = z.strictObject({
  user: z.string().min(1),
  filter: Filter,
  relaxed: z.array(RelaxStep).default([]),
  faq: z.array(z.int()).default([]),
  firstTrip: z.int().optional(),
  mustShow: z.array(z.string()).min(1),
  mustNotShow: z.array(z.string()),
});
export type EvalTurn = z.infer<typeof EvalTurn>;

const EvalCase = z.strictObject({
  id: z.string(),
  note: z.string(),
  today: z.iso.date(),
  start: Filter,
  turns: z.array(EvalTurn).min(2).max(4),
});
export type EvalCase = z.infer<typeof EvalCase>;

export const loadCases = (): EvalCase[] => {
  const folder = join(import.meta.dirname, "cases");
  return readdirSync(folder).map((file) => {
    const evalCase = EvalCase.parse(JSON.parse(readFileSync(join(folder, file), "utf8")));
    if (file !== `${evalCase.id}.json`) throw new Error(`${file} holds case ${evalCase.id}`);
    return evalCase;
  });
};
