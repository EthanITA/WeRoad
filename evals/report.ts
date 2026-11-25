import { SearchFilter } from "../shared/search.ts";
import { canonical, type Model, type TurnScore } from "./score.ts";

export type State = "own" | "reset";

export interface TurnRow extends TurnScore {
  state: State;
  case: string;
  turn: number;
  run: number;
  filter: SearchFilter;
  reply: string;
  ms: number;
  usd: number;
  calls: number;
}

export interface RunError {
  state: State;
  message: string;
}

export interface Report {
  model: Model;
  runs: number;
  startedAt: string;
  rows: TurnRow[];
  errors: RunError[];
}

interface TurnStats {
  name: string;
  total: number;
  exact: number;
  shows: number;
  agree: number;
  missed: string[];
}

const share = (part: number, whole: number): string =>
  whole ? `${part}/${whole} (${Math.round((part / whole) * 100)}%)` : "none to score";

const percentile = (values: number[], p: number): number => {
  const ordered = values.toSorted((a, b) => a - b);
  return ordered[Math.max(0, Math.ceil((p / 100) * ordered.length) - 1)] ?? 0;
};

const seconds = (ms: number): string => `${(ms / 1000).toFixed(1)} s`;
const sum = (values: number[]): number => {
  let total = 0;
  for (const value of values) total += value;
  return total;
};

const byTurn = (rows: TurnRow[]): TurnStats[] =>
  [...Map.groupBy(rows, (row) => `${row.case} turn ${row.turn}`)].map(([name, group]) => ({
    name,
    total: group.length,
    exact: group.filter((row) => row.exact).length,
    shows: group.filter((row) => row.shows).length,
    agree: Math.max(...[...Map.groupBy(group, (row) => canonical(row.filter)).values()].map(({ length }) => length)),
    missed: group.flatMap((row) => Object.entries(row.fields).flatMap(([key, right]) => (right ? [] : [key]))),
  }));

const measures = (rows: TurnRow[], errors: number): [string, string][] => {
  const count = (pick: (row: TurnRow) => boolean | undefined): number => rows.filter(pick).length;
  const turns = byTurn(rows);
  const stable = turns.filter(({ agree, total }) => agree === total).length;
  const ranked = rows.filter((row) => "firstTrip" in row);
  const zeroBefore = { actual: count((row) => row.zeroBefore), expected: count((row) => row.zeroBeforeExpected) };
  const ms = rows.map((row) => row.ms);
  const usd = sum(rows.map((row) => row.usd));
  const answered = Math.max(rows.length, 1);
  return [
    ["Turns answered", `${rows.length}`],
    ["Filter exactly right", share(count((row) => row.exact), rows.length)],
    ["Tours shown and hidden right", share(count((row) => row.shows), rows.length)],
    ["FAQ cited right", share(count((row) => row.faq), rows.length)],
    ["Mood ranks the right trip first", share(ranked.filter((row) => row.firstTrip).length, ranked.length)],
    ["Same filter in every run", `${share(stable, turns.length)} turns`],
    ["Zero results before the ladder", `${zeroBefore.actual}, expected ${zeroBefore.expected}`],
    ["Zero results after the ladder", `${count((row) => row.zeroAfter)}`],
    ["Latency per turn", `p50 ${seconds(percentile(ms, 50))}, p95 ${seconds(percentile(ms, 95))}`],
    ["Cost", `$${(usd / answered).toFixed(5)} a turn, $${usd.toFixed(4)} in all`],
    ["API calls per turn", (sum(rows.map((row) => row.calls)) / answered).toFixed(1)],
    ["Unbookable tours shown", `${count((row) => row.unbookable.length > 0)}`],
    ["Tour cards outside the results", `${count((row) => row.strayCards.length > 0)}`],
    ["Errors", `${errors}`],
  ];
};

const fieldShare = (rows: TurnRow[], key: keyof SearchFilter): string | undefined => {
  const scored = rows.filter((row) => key in row.fields);
  return scored.length ? share(scored.filter((row) => row.fields[key]).length, scored.length) : undefined;
};

const firstMisses = (rows: TurnRow[]): Map<string, number> => {
  const misses = new Map<string, number>();
  for (const conversation of Map.groupBy(rows, (row) => `${row.case} ${row.run}`).values()) {
    const miss = conversation.find((row) => !row.exact);
    const name = miss && `${miss.case} turn ${miss.turn}`;
    if (name) misses.set(name, (misses.get(name) ?? 0) + 1);
  }
  return misses;
};

const missedTurns = (own: TurnRow[], reset: TurnRow[]): string[] => {
  const onReset = new Map(byTurn(reset).map((stats) => [stats.name, stats]));
  const first = firstMisses(own);
  return byTurn(own).flatMap(({ name, total, exact, shows, agree, missed }) => {
    const alone = onReset.get(name);
    if (Math.min(exact, shows, agree) === total && alone?.exact === alone?.total) return [];
    const cells = [
      name,
      `${exact}/${total}`,
      `${alone?.exact ?? 0}/${alone?.total ?? 0}`,
      `${agree}/${total}`,
      `${shows}/${total}`,
      first.get(name) ?? 0,
      [...new Set([...missed, ...(alone?.missed ?? [])])].join(", "),
    ];
    return [`| ${cells.join(" | ")} |`];
  });
};

export const renderReport = ({ model, runs, startedAt, rows, errors }: Report): string => {
  const own = rows.filter((row) => row.state === "own");
  const reset = rows.filter((row) => row.state === "reset");
  const failed = (state: State): number => errors.filter((error) => error.state === state).length;
  const resetMeasures = measures(reset, failed("reset"));
  const summary = measures(own, failed("own")).map(
    ([label, value], index) => `| ${label} | ${value} | ${resetMeasures[index]?.[1]} |`,
  );
  const missed = missedTurns(own, reset);
  const unbookable = rows.flatMap(({ state, case: id, turn, run, unbookable: tours }) =>
    tours.length ? [`- ${state} state, ${id} turn ${turn} run ${run}: ${tours.join(", ")}`] : [],
  );
  const lines = [
    `# Eval on ${model}, ${runs} ${runs === 1 ? "run" : "runs"} each way, ${startedAt}`,
    "",
    "Own state carries the model's filter into the next turn, and reset starts each turn from the expected one.",
    "",
    "| Measure | Own state | Reset each turn |",
    "| --- | --- | --- |",
    ...summary,
    "",
    "## Fields",
    "",
    "| Field | Own state | Reset each turn |",
    "| --- | --- | --- |",
    ...SearchFilter.keyof().options.flatMap((key) => {
      const [inOwn, onReset] = [fieldShare(own, key), fieldShare(reset, key)];
      return inOwn || onReset ? [`| ${key} | ${inOwn ?? "not scored"} | ${onReset ?? "not scored"} |`] : [];
    }),
    ...(missed.length
      ? [
          "",
          "## Turns that missed",
          "",
          "Columns count own-state runs except Exact on reset. A turn exact on reset only inherited its miss.",
          "",
          "| Turn | Exact | Exact on reset | Same filter | Tours right | First miss | Fields missed |",
          "| --- | --- | --- | --- | --- | --- | --- |",
          ...missed,
        ]
      : []),
    ...(unbookable.length ? ["", "## Unbookable tours shown", "", ...unbookable] : []),
    ...(errors.length
      ? ["", "## Errors", "", ...errors.map(({ state, message }) => `- ${state} state, ${message}`)]
      : []),
  ];
  return `${lines.join("\n")}\n`;
};
