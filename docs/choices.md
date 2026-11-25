# Choices

The model never picks a trip. It turns each message into a change to one search filter, and code runs the search, hides every departure that can't be booked and widens the search when nothing matches. So a sold-out departure can't reach the user whatever the model writes, and an empty search goes down a fixed ladder in code before the user sees it.

```mermaid
flowchart LR
  P["search page<br/>bar, dates, filters, chat"] -->|current filter and the chat| M["Claude Haiku 5.5"]
  M -->|"update_search: set, clear"| S["search in code<br/>bookable departures only"]
  M -->|answer_faq| C["FAQ card"]
  S -->|zero trips| L["relax ladder"]
  L --> S
  S -->|trips| P
  S -->|"tour ids, no titles or prices"| M
  M -->|"reply, trips only as :tour{id}"| P
```

## What I built

One Nuxt page with the search bar, the result list and a chat that starts from whatever the bar and the filters hold. The model has two tools. `update_search` changes the filter with a patch, `set` for the fields that change and `clear` for the ones to drop, so a constraint from two turns ago stays until the user drops it. `answer_faq` shows one help-centre article as a card. The reply is Comark markdown and can show a trip only as a `:tour{id}` node, which [the page renders only for a tour in the current results](../app/components/prose/tour.vue).

[`pnpm eval`](../evals/run.ts) runs 30 conversations, 64 turns in all, through the same [`assistantTurn`](../server/utils/assistant.ts) the API calls. It checks the whole filter after every turn, the tours that must and must not show, the FAQ cited, latency and cost, and it fails on any unbookable tour. Each case runs 3 times in own state, which carries the model's filter into the next turn the way a user lives it, and 3 times reset to the expected filter, so a miss that shows only in own state was carried over from an earlier turn.

## What I left out

Auth, booking, real integrations, personalisation, other languages and a polished UI, because each one takes time from what decides whether the assistant works: the filter it produces and the trips it may show. There's no deployed link, because it runs from the README with a key in `.env` and a public page would spend the key on anyone who opens it. There's no FAQ retrieval, because all 50 fit in context, and with the instructions and the tools they make a cached prefix of about 14k tokens, and no LLM judge in the eval, because the output is a filter, and exact match is free, repeatable and says which field missed.

## Never a departure you can't book

A departure shows only when its status is PLANNED, ALMOST_CONFIRMED, CONFIRMED or ALMOST_FULL, it has seats left and it starts on or after today. The data needs all three checks. 129 NOT_AVAILABLE departures still show seats left, and 30 departures have 0 seats with a status other than SOLD_OUT. The statuses are an allowlist, so a status added later stays hidden until someone allows it. The rule trusts `seatsLeft`, which the export defines as the seats still available, because `maxPax` minus `paxBooked` disagrees with it on 315 of the 500 departures.

The rule is one Drizzle subquery, [`bookableTours(today)`](../server/utils/bookable-tours.ts), that every search and every relax step selects from, so no code reads the departures table around it. [Its test](../server/utils/bookable-tours.test.ts) fails when any of the three checks is removed, and both eval reports show 0 unbookable tours.

## Today is 16 October 2026

The export is dated 16 October 2026, and the case's own example is "I only have 19–24 October". On the real date that means October 2027, after the last departure in the data, so the example could only fail. Today comes from one `TODAY` setting in [env.ts](../server/utils/env.ts) with 2026-10-16 as its default, and every query takes it as an argument. I kept `samples/` as WeRoad sent it instead of moving the dates, because one setting is easier to see and undo than 500 changed dates. On 16 October, 330 departures are bookable and every trip keeps at least one.

## Zero results: the relax ladder

When the search finds nothing, [code relaxes it in a fixed order](../server/utils/relax.ts) and stops at the first step that finds trips:

1. dates a week wider on each side, the return date included
2. budget up 20%
3. drop the bar text, activities, trip styles, length and effort
4. turn a mood filter back into ranking
5. widen destinations to their continents
6. drop the dates
7. drop the budget
8. drop the destinations and continents

Each step keeps the ones before it, and the result lists the steps that ran, so the page and the reply say what was widened. The order goes from what a traveller bends most easily, a few days or a bit of budget, to what defines the trip, the dates, the budget and the place. "I only have 19–24 October" finds nothing on 16 October, and the first step finds Athens, Iceland, Copenhagen, Transylvania and Morocco. The ladder runs on the plain search page too. In the eval, 27 turns found nothing before the ladder and none after it. The last two steps catch what the others can't: a budget under €199 still finds nothing after the 20% raise, because the cheapest bookable departure costs €239, and the 18-25 age band has no departure in Oceania. The age band is never dropped, because the model sets it only from the user's own age and the data calls it the departure's age group. Every age band has bookable departures on 16 October, so the ladder always ends on trips. The reply doesn't always know why a step ran, because the steps say what was dropped and not which field found nothing, so a 23-year-old asking for Australia hears that Australia has no bookable departures, when it has none for the 18-25 age band. I considered nearest-miss scoring, which ranks every departure by how far it misses each constraint, and picked the ladder because one ordered list is easier to explain to a user and to test.

## Moods rank, and filter only when asked

Each trip scores 0 to 100 on party, relax, nature, culture and history, and the export says these scores are randomly perturbed. So "something relaxing" only orders the results by that score, and no trip is cut on noise. Only an explicit ask like "only party trips" filters, at 60 or more ([`moodFilterScore`](../shared/search.ts)), which keeps 5 trips for party. When a mood filter finds nothing, step 4 of the ladder turns it back into ranking. The right trip comes first on all 12 mood turns in the eval.

## Haiku 5.5 against Sonnet 5.5

The assistant runs Claude Haiku 5.5 at effort low. Both models ran the full eval on the same code, and the reports are in the repo: [Haiku 5.5](../evals/reports/2026-11-25T12-48-16-claude-haiku-5-5.md) and [Sonnet 5.5](../evals/reports/2026-11-25T12-52-12-claude-sonnet-5-5.md).

| | Haiku 5.5 | Sonnet 5.5 |
| --- | --- | --- |
| Filter exactly right, own state | 190/192 | 192/192 |
| Filter exactly right, reset each turn | 191/192 | 192/192 |
| FAQ cited right, own state | 192/192 | 192/192 |
| Latency per turn, p50 and p95 | 2.4 s and 3.3 s | 3.1 s and 4.0 s |
| Cost per turn | $0.00050 | $0.00657 |
| Unbookable tours shown | 0 | 0 |

Haiku is 13 times cheaper and 0.7 s faster at the median. Its misses are one run that kept the README's "cooking class" as bar text, which carried to the next turn, and one reset run that widened Bali in December to more destinations, and in all three the page still showed the right tours. On a search page, where every second is felt, that trade goes to Haiku.

After a search the model sees the filter, the relax steps, the number of trips and for each of the first six trips only its destination and up to three tour ids. On the first runs Haiku wrote titles, prices and dates into its reply although the prompt said not to, so I took them out of what it sees. The instructions and the FAQs are a cached system prompt, and the current search is a note after the latest message, so the cached part never changes between turns. The [prompt](../server/utils/prompt.ts) changed twice from eval misses. The model sees only the text of its earlier replies, so after one FAQ answer it often answered the next question without the card, and one line telling it so took that from 9 misses in 20 replays of one conversation to 0 in 40. One more change I reverted, because the model then kept the bar text instead of turning it into fields in 11 of 60 turns.

## Strict tool schemas are off

With `strict: true` the API refused `update_search` with "Schema is too complex". I traced it to the three trip styles with an ampersand, such as Art & Culture, because the same schema without them passes. Each new strict schema also took 37 to 54 seconds on its first call and about 1.2 seconds after, so the first user each day would wait about 45 seconds. So the tools aren't strict. The enums stay in the schema to guide the model, and zod checks every tool input in [`assistantTurn`](../server/utils/assistant.ts) before anything runs. A failed check goes back to the model as a tool error and it fixes the input in the next call, so a wrong value never reaches the search.

## migrateSync, a Drizzle internal

The first migration creates the schema and the second loads `samples/*.json` through a `before.ts` hook beside it, which runs once per database right before that migration's SQL, so a later migration never loads the samples again. Drizzle's public `migrate()` applies the whole folder and can't stop before one migration, so [migrate.ts](../server/db/migrate.ts) calls `migrateSync` from `drizzle-orm/sqlite-core/async/session` with `db._.session`. Those are internals of a release candidate, so `drizzle-orm` is pinned exactly to 1.0.0-rc.6, and every test that needs the database migrates through this path, so an upgrade that moves it fails typecheck and the tests.

## The store id is written out

The page keeps its state in one Pinia store, [`$search = defineStore("search", ...)`](../app/stores/search.ts). Pinia takes the id as the first argument in both of its forms, and reading it from the variable name would need a custom Nuxt build module, which is more machinery than one store is worth.

## What ships first in production

First the search page without the chat, with hybrid search for the text box and the ladder for zero results. The case says a good share of text searches return nothing even when matching trips exist, which is a retrieval problem, and the prototype shows it at 50 trips. Its text match is a LIKE over titles, descriptions and the itinerary, so "cooking classes" matched no trip until the prompt asked for the singular, and "cooking with local families" never matches "cooking class". Keyword search and embeddings merged by rank find those trips and rank the near ones lower, and no chat model runs. I'd A/B test it against today's search on the share of searches with zero results and the share that end on a trip page.

Then the assistant, as an A/B test on a share of search sessions, with `bookableTours` reading live availability and today as the real date. The main measure is bookings started per session, next to sessions that reach a trip page and turns before the first trip click. Cost per session, p95 latency and unbookable tours shown, which must stay at 0, are guardrails.

From day one, real conversations feed the eval. A turn that goes wrong becomes a case, and the eval runs on every prompt or model change, because a full run on Haiku costs about $0.18.
