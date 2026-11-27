# WeRoad trip assistant

An assistant beside WeRoad's search page. It starts from the user's current search, refines it over several turns in natural language, never shows a departure that can't be booked, and turns zero results into the closest options. The case is in `README.md` and WeRoad's data in `samples/`.

## Commands

```sh
pnpm install
pnpm db:migrate  # creates .data/weroad.db and loads samples/*.json on the first run
pnpm dev         # migrates, then serves the app on localhost:3000
pnpm build
pnpm typecheck
pnpm test
pnpm eval        # writes a report to evals/reports/
pnpm db:generate # writes a migration after a change to server/db/schema.ts
```

## Database

SQLite through Drizzle on Node's built-in `node:sqlite`, in `.data/weroad.db`, which is never committed and which the server opens read-only. Migrations live in `server/db/migrations/`: the first creates the schema and the second loads `samples/*.json`. A `before.ts` beside a migration runs once per database, right before that migration's SQL, so a later migration never loads the samples again. To reload them, delete the file and run `pnpm db:migrate`.

## Evals

`evals/cases/*.json` holds one conversation per file, 2 to 4 turns on the case's `today`, with the whole filter expected after each turn, the relax steps when the strict search is empty, the FAQ ids an answer may cite, and tour ids that must and must not show. The ids come from the migrated database, and `evals/cases.test.ts` runs the real search on every expected filter and fails when its relax steps, its first trip or the tours it shows disagree with the case.

`pnpm eval` runs each case `--runs` times, 3 by default, through `assistantTurn` both ways. Own state, the headline, starts each turn from the filter the model left, and reset starts it from the expected filter, so a turn exact only on reset inherited its miss. Every field scores by equality except activities, which pass when the model's activities show the case's tours, and the command exits 1 on an error or an unbookable tour.

## Rules

- The model never adds a trip. It turns each message into a change to one structured filter through `update_search`, code searches, hides and ranks the trips, and the model sees only the destinations and tour ids of the first results, so its Comark reply can show a trip only as a `:tour{id}` node, which the page renders only for a tour in the results. An unbookable departure or a trip that isn't in the data can't reach the user through the model.
- `assistantTurn` in `server/utils/assistant.ts` is the one path that `POST /api/assistant` and the eval call. It runs Claude Haiku 5.5 at effort low with two tools, `update_search` and `answer_faq`, whose input zod checks before anything runs, and a failed check goes back to the model as a tool error. The instructions in `server/utils/prompt.ts` and the FAQs sit in a cached system prompt with today after them, and the current search is a system note after the latest message. A turn is usually two calls, one for the tools and one for the reply after the search result. The SDK reads `ANTHROPIC_API_KEY` from the environment.
- `POST /api/assistant` streams the turn as server-sent events through `AssistantStream` in `shared/assistant.ts`: each tool part as it runs, the search result straight after `update_search`, the reply in pieces that never stop inside a `:tour` node and join into the turn's reply, text before a tool call included, and last the whole turn, which is what `assistantTurn` returns to the eval. A turn that fails after the stream began ends on `failed`, and a bad body is still a 400.
- A departure is bookable when its status is PLANNED, ALMOST_CONFIRMED, CONFIRMED or ALMOST_FULL, it has seats left and it starts on or after today. The rule is `bookableTours(today)` in `server/utils/bookable-tours.ts`, a subquery that every search and every relax step selects from, so no code reads `tours` directly.
- Today is pinned to 2026-10-16, the export date, through the `TODAY` setting in `server/utils/env.ts`, because the README's own "19–24 October" example only works on that clock.
- `samples/*.json` stays as WeRoad sent it. Anything the data needs, such as a missing continent, is fixed in the migration that loads it.
- All 50 FAQs go in the model's context, with no retrieval.
- A plain mood word ranks the trips by its score. Only an explicit ask such as "only party trips" filters, at `moodFilterScore`, 60, in `shared/search.ts`.
- Zero results go down the ladder in `server/utils/relax.ts`, which stops at the first rung with trips: dates a week wider each side, budget up 20%, drop the text, activities, types, length and effort, turn a mood filter back into ranking, widen destinations to their continents, drop the dates, drop the budget, drop the destinations and continents. Each rung keeps the ones before it, and the result lists the rungs that ran so the reply can say what it relaxed. The age band is never dropped, because it comes from the user's own age.
- Out of scope: auth, booking, integrations, personalisation and other languages.

## Code

- TypeScript only. Nuxt with `ssr: false`, on `future.compatibilityVersion: 5`, and Pinia for shared state. Version 5 turns off Nitro's h3 auto-imports, so server code imports them from `h3`.
- `shared/` holds what the app and the server both import: `catalog.ts` for the data's enums, `search.ts` for the filter, the `update_search` patch and the result, and `assistant.ts` for the chat message, the assistant's parts and the events that stream a turn.
- Every external input (JSON files, environment, request bodies) goes through a zod v4 schema once, at the edge. No `as` on data.
- Const arrow functions, with explicit return types on exports. `interface` for object shapes, `type` for unions.
- `undefined` for no value, and `null` only where a database column or foreign JSON needs it.
- No comments unless they say why. Kebab-case file names.
- `/` frames the site at `runtimeConfig.public.weroadUrl` in an iframe named `weroad`, with the assistant as a panel over it, and `/search` is the plain search page with the bar. On `/` a trip link opens in that frame through the `tripTarget` injection, and anywhere else in a new tab. Whether the panel is closed, open or expanded is `panel` in the `$search` store. That store reads the assistant's stream with `AssistantStream.read`, so the trips land on `results` before the reply and the reply grows on each `text`. A turn that fails before its first event drops the user's message, and one that fails after it keeps what arrived.
- `app/assets/css/main.css` holds WeRoad's tokens, the `typo-*` utilities and the Vue transition classes. The look lives in the primitives in `app/components/ui/`, with state on a `data-*` attribute that their scoped style selects. A plugin in `nuxt.config.ts` gives every Vue style block `main.css` as its Tailwind reference, so a scoped style uses `@apply` with no `@reference` line. Other components use Tailwind for layout and a `typo-*` class for text, and set a token colour only where the design spec names one, such as violet on the assistant's sparkle or the scoped styles of the launcher, panel, chat and trip card.
- pnpm only.

## Branches and commits

- One branch per chunk off main, such as `feat/ingest`, merged into main with `--no-ff` so each chunk shows in the history. Nothing is pushed without the owner.
- One-line messages, `type(scope): description`, with no body. A refactor goes in its own commit, apart from the behaviour change.

## Done

A chunk is done when `pnpm typecheck`, `pnpm test` and `pnpm build` pass, the change works through its real command, and the `reviewer` agent in `.claude/agents/` finds nothing that breaks these rules.
