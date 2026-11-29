# System design

How the prototype is put together: the five tables and why they look the way they do, the SQL each filter becomes, and the path a request takes from the page through the API to SQLite and back. [choices.md](choices.md) says what I built and why, and this is the layer under it. Every query here is what Drizzle printed with its logger on, run on the code in this repo against the migrated database with today pinned to 16 October 2026.

```mermaid
flowchart LR
  subgraph Browser
    P["pages/index.vue<br/>pages/search.vue"] --> S["$search store<br/>app/stores/search.ts"]
  end
  subgraph Server["Nitro server"]
    RS["POST /api/search"] --> F["findTrips<br/>server/utils/search.ts"]
    RA["POST /api/assistant"] --> T["assistantTurn<br/>server/utils/assistant.ts"]
    T --> F
    F --> B["bookableTours(today)"]
    F --> L["ladder<br/>server/utils/relax.ts"]
  end
  S -->|"filter"| RS
  RS -->|"SearchResult JSON"| S
  S -->|"filter and messages"| RA
  RA -->|"server-sent events"| S
  T <-->|"Messages API, streamed"| C["Claude Haiku 5.5"]
  B --> D[("SQLite<br/>.data/weroad.db<br/>read-only")]
  F --> D
  J["samples/*.json"] -->|"pnpm db:migrate, once"| D
```

`shared/` holds the contracts both sides import: the filter and its patch in [shared/search.ts](../shared/search.ts), the chat message and the stream events in [shared/assistant.ts](../shared/assistant.ts), and the data's enums in [shared/catalog.ts](../shared/catalog.ts). So the store and the routes type-check against the same shapes, and each route parses its body once with zod.

## The data model

```mermaid
erDiagram
  travels ||--|{ tours : "departs as, 10 each"
  travels ||--|{ itinerary_days : "runs as"
  travels ||--|{ travel_types : "is styled as, 1 to 4"
  travels |o..o{ faqs : "by destination name, no key"

  travels {
    integer id PK "the export's id"
    text slug UK
    text url
    text title
    text destination "country, 50 distinct"
    text continent "filled at load when empty"
    text destinationLabel
    integer numberOfDays
    text startingPlace
    text endingPlace
    text arrivalAirportCode
    text arrivalAirportCity
    text travelStyle
    text physicalRating "LOW, MEDIUM, HIGH"
    integer moodParty "0 to 100"
    integer moodRelax
    integer moodNature
    integer moodCulture
    integer moodHistory
    text shortDescription "nullable"
    text description
    real ratingValue "nullable"
    integer ratingCount "nullable"
  }
  tours {
    text id PK "the export's id, such as 14-7"
    integer travelId FK "indexed"
    text startingDate "YYYY-MM-DD"
    text endingDate "YYYY-MM-DD"
    integer priceEur
    integer basePriceEur "nullable, the old price"
    text salesStatus "7 values"
    integer isConfirmed "boolean"
    integer maxPax
    integer seatsLeft
    integer paxBooked
    integer privateRoomBookable "boolean"
    integer isWomenOnly "boolean"
    text ageBand "18-25, 25-35, 25-49"
  }
  itinerary_days {
    integer travelId PK, FK
    integer day PK
    text title
    text nights "nullable"
    text highlights "JSON array of strings"
  }
  travel_types {
    integer travelId PK, FK
    text type PK "17 distinct"
  }
  faqs {
    integer id PK
    text scope "general or destination"
    text destination "nullable"
    text title
    text body
    text url
  }
```

| Table | One row per | Rows | Primary key | From the export |
| --- | --- | --- | --- | --- |
| travels | trip | 50 | `id` | `travels[]`, with moods, rating and arrival airport flattened into columns |
| tours | departure | 500, 10 per trip | `id`, a text id such as `14-7` | `travels[].tours` |
| itinerary_days | day of a trip | 392 | `travelId`, `day` | `travels[].itinerary` |
| travel_types | style of a trip | 91, 17 distinct styles | `travelId`, `type` | `travels[].travelTypes` |
| faqs | help-centre article | 50 | `id` | `faqs[]` |

The schema is [server/db/schema.ts](../server/db/schema.ts), and the SQL it creates is the [first migration](../server/db/migrations/20261125004007_schema/migration.sql).

## Why the schema looks like this

### The tables follow the export

`trips.json` is one array of trips, and each trip nests its departures, its itinerary and its styles. Each nested array became a table with a foreign key to its trip, and the names stay close to the export's: `travels` and `tours` as they are, `itinerary` and `travelTypes` as `itinerary_days` and `travel_types`, and a flattened field with its parent in its name, such as `moodParty` or `arrivalAirportCode`. So anyone can go from a field in the JSON to its column without a glossary. The code calls a travel a trip and the page calls a tour a departure.

The split follows what a search filters. One search mixes conditions on the trip, such as where it goes, how long and how hard it is and its moods and styles, with conditions on one departure, such as its dates, price, status, seats and age band. With departures as rows, both kinds are a WHERE clause on one join and SQLite returns only the departures that pass. Kept as a JSON array inside each trip, the bookable rule and the price and date filters would have to run through `json_each` or in TypeScript after the query.

### A departure keeps the export's id

`tours.id` is the export's own text id, such as `14-7`. That string is what the model writes in `:tour{id="14-7"}`, what [the page looks up](../app/components/prose/tour.vue) in its current results before it renders a card, and what the eval cases list as tours that must show. An integer key of my own would need a mapping in each of those three places.

### The bookable rule is a subquery that takes today

A departure can be booked when its status is PLANNED, ALMOST_CONFIRMED, CONFIRMED or ALMOST_FULL, it has seats left and it starts on or after today. That rule is [`bookableTours(today)`](../server/utils/bookable-tours.ts), a Drizzle subquery, and every search selects from it, so no search reads `tours` around it. It isn't a view, because a SQLite view can't take a parameter and today has to be one, pinned to 16 October for the demo and moved with `TODAY`. It isn't a stored `isBookable` column either, because that goes stale the day after it is written and the server opens the file read-only. SQLite flattens the subquery into the outer query, so it costs nothing, as the plan below shows.

### Moods, rating and airport are columns

Each trip has five mood scores, and they became five integer columns, `moodParty` to `moodHistory`. Ranking sums the moods the user asked for in ORDER BY and a mood filter compares one column with 60, so with a column per mood both stay a plain expression. A JSON object would need `json_extract` in both places, and a moods table would need a join per mood. The rating became `ratingValue` and `ratingCount`, both nullable because 5 trips have no rating, and the arrival airport became its code and its city.

### Styles get a table, highlights stay JSON

`travel_types` has one row per trip and style. The style filter means any of these styles, which is an EXISTS with IN that the table's primary key answers alone. And [`vocabulary()`](../server/utils/search.ts) reads the distinct styles and destinations to build the enums in the request schema and in the `update_search` tool, so neither the page nor the model can name a style or a country that isn't in the data.

The itinerary highlights stay a JSON array in a text column, because nothing reads them one by one. The text search runs LIKE over the whole column, and `%cooking class%` matches inside the array just as it would in a table of highlights, without the extra join.

### Child keys start with travelId

`itinerary_days` is keyed on `travelId` and `day`, and `travel_types` on `travelId` and `type`. The search reaches both tables only from a trip, through an EXISTS subquery on `travels.id`, and SQLite answers those subqueries from the two primary keys, so neither table needs an index of its own. The one other read, the distinct styles for the vocabulary, scans 91 rows.

### Continent is never empty

15 trips have no continent in the export, Indonesia and Vietnam among them, so "somewhere in Asia" would miss them. The [loading migration](../server/db/migrations/20261125004008_samples/before.ts) fills the continent from the country with a fixed map and throws on a country the map doesn't know, so a new export with a new country fails the migration instead of quietly dropping out of every continent search. `samples/` stays as WeRoad sent it.

### Plain types

SQLite has no date type, so dates are ISO text, `YYYY-MM-DD`, which sorts in date order, so comparisons and ORDER BY work on the text as they would on dates. zod checks the format when the loader reads the JSON and when a filter arrives. Prices are whole euros in the export, so they're integers, with no cents and no floats. Booleans are 0 and 1, which Drizzle reads back as booleans. The `salesStatus`, `physicalRating`, `ageBand` and `continent` columns are text typed from `shared/catalog.ts`. SQLite has no enum type and Drizzle adds no CHECK for them, so the loader's zod schema is what keeps a wrong value out, which holds because the loader is the only thing that writes.

### Every field is kept, even unused

The loader keeps every field of the export, so the database is the export in tables, and deleting the file and migrating again gives the same rows. That includes 12 columns no code uses today, because the bookable subquery and the FAQ read select them with every other column and nothing reads them after: `slug`, `startingPlace`, `endingPlace`, `arrivalAirportCode`, `arrivalAirportCity`, `travelStyle`, `nights`, `maxPax`, `paxBooked`, `privateRoomBookable`, `isWomenOnly` and the FAQ `scope`. A filter on one of them, such as a private room, is one more field in the filter and one more WHERE condition, with no migration and no reload. `paxBooked` stays out of every rule, because `maxPax` minus `paxBooked` disagrees with `seatsLeft` on 315 of the 500 departures, and the export defines `seatsLeft` as the seats still available.

### A read-only file, built by migrations

The database is one SQLite file, `.data/weroad.db`, opened through Node's built-in `node:sqlite`, so there is no native module to build and no server to start, and a reviewer gets it from `pnpm dev`. That fits a prototype with no public link and 500 departures. [The server opens it](../server/utils/db.ts) with `readOnly: true`, so no request can change the data. Two migrations build it, the first creating the tables and the second loading `samples/*.json` through a `before.ts` hook, once per database, as the last diagram shows. `node:sqlite` turns foreign keys on by default, so every tour, day and style row is checked against its trip as it goes in, all in one transaction.

### One index no query uses yet

`tours_travel_id` indexes `tours.travelId`, the column a foreign key's child side usually gets an index on. No query uses it today, because every search starts from the departures and finds each trip by the integer primary key of `travels`, which is what the plan shows. A page that lists one trip's departures would use it, and at 500 rows it costs nothing either way.

## From a filter to SQL

The page and the model both speak one `SearchFilter`, defined in [shared/search.ts](../shared/search.ts). `matchTrips` in [server/utils/search.ts](../server/utils/search.ts) turns each field the filter holds into one condition and ANDs them, and a field that is absent adds nothing, so an empty filter returns every bookable departure, 330 of them on 16 October.

| Field | Example | Condition | Table | What the ladder does |
| --- | --- | --- | --- | --- |
| `text` | "beach" typed in the bar | `title`, `shortDescription` or `description` LIKE `%beach%`, or an itinerary day whose `title` or `highlights` match | travels, itinerary_days | step 3 drops it |
| `activities` | cooking class | the same LIKE group once per activity, ANDed, so every activity has to appear | travels, itinerary_days | step 3 drops them |
| `destinations` | Indonesia | `destination IN (...)`, ORed with continents | travels | step 5 widens them to their continents, step 8 drops them |
| `continents` | Asia | `continent IN (...)`, ORed with destinations | travels | step 8 drops them |
| `departure` | 19 to 24 October | `startingDate` between from and to, both included | tours | step 1 widens it 7 days each side, step 6 drops it |
| `returnBy` | 24 October | `endingDate` on or before it | tours | step 1 adds 7 days, step 6 drops it |
| `days` | 7 to 14 | `numberOfDays` at least min and at most max | travels | step 3 drops it |
| `maxPriceEur` | 1000 | `priceEur` at most 1000 | tours | step 2 raises it 20%, step 7 drops it |
| `travelTypes` | Beach Life | a `travel_types` row of the trip with `type IN (...)` | travel_types | step 3 drops them |
| `maxPhysical` | MEDIUM | `physicalRating IN ('LOW', 'MEDIUM')`, every level up to the one given | travels | step 3 drops it |
| `ageBand` | 25-35 | `ageBand = '25-35'` | tours | never dropped, because it comes from the user's own age |
| `moods`, rank | relax | sorts by `moodRelax`, highest first, before the date | travels | stays |
| `moods`, filter | only party | `moodParty` at least 60 | travels | step 4 turns it into ranking |

Every query also carries the bookable conditions. It sorts first by the sum of the moods the filter names, when it names any, then by `startingDate` and then by tour id, so the order never changes between two runs of the same filter.

Destinations and continents are ORed, so "Japan or anywhere in Europe" is one filter. A trip condition removes the trip with all its departures, and a departure condition removes only that departure, so a trip shows with the departures that passed. The query returns one row per departure and `findTrips` groups the rows by trip in the order they came, so each trip is placed by its best row, which is the highest sum of the moods the filter names and the earliest departure after that. LIKE in SQLite ignores case for ASCII letters, so "cooking class" finds "Cooking Class", and the text reaches SQL only as a bound parameter.

When the strict search finds nothing, `findTrips` walks the [ladder](../server/utils/relax.ts) and runs `matchTrips` again after each step that changes the filter, stopping at the first one with trips. The result keeps the user's own filter and lists the steps that ran in `relaxed`, so the chips still show what the user asked and the notice says what was widened.

### The query

This is the query for a filter that sets every field, with Drizzle's placeholders replaced by the values it bound and each condition marked with the field it comes from.

```sql
SELECT travels.id, travels.title, travels.url, travels.destination, travels.destinationLabel,
       travels.continent, travels.numberOfDays, travels.ratingValue, travels.ratingCount,
       bookable_tours.id, bookable_tours.startingDate, bookable_tours.endingDate,
       bookable_tours.priceEur, bookable_tours.basePriceEur, bookable_tours.seatsLeft,
       bookable_tours.salesStatus, bookable_tours.isConfirmed
FROM (
  SELECT id, travelId, startingDate, endingDate, priceEur, basePriceEur, salesStatus, isConfirmed,
         maxPax, seatsLeft, paxBooked, privateRoomBookable, isWomenOnly, ageBand
  FROM tours
  WHERE salesStatus IN ('PLANNED', 'ALMOST_CONFIRMED', 'CONFIRMED', 'ALMOST_FULL')
    AND seatsLeft > 0
    AND startingDate >= '2026-10-16'                                   -- today
) AS bookable_tours
INNER JOIN travels ON travels.id = bookable_tours.travelId
WHERE (travels.title LIKE '%beach%'                                    -- text
       OR travels.shortDescription LIKE '%beach%'
       OR travels.description LIKE '%beach%'
       OR EXISTS (SELECT day FROM itinerary_days
                  WHERE itinerary_days.travelId = travels.id
                    AND (itinerary_days.title LIKE '%beach%' OR itinerary_days.highlights LIKE '%beach%')))
  AND (travels.title LIKE '%snorkeling%'                               -- activities, one group each
       OR travels.shortDescription LIKE '%snorkeling%'
       OR travels.description LIKE '%snorkeling%'
       OR EXISTS (SELECT day FROM itinerary_days
                  WHERE itinerary_days.travelId = travels.id
                    AND (itinerary_days.title LIKE '%snorkeling%' OR itinerary_days.highlights LIKE '%snorkeling%')))
  AND (travels.destination IN ('Indonesia') OR travels.continent IN ('Asia'))   -- destinations, continents
  AND bookable_tours.startingDate >= '2026-12-01'                     -- departure.from
  AND bookable_tours.startingDate <= '2026-12-31'                     -- departure.to
  AND bookable_tours.endingDate <= '2027-01-10'                       -- returnBy
  AND travels.numberOfDays >= 7                                        -- days.min
  AND travels.numberOfDays <= 14                                       -- days.max
  AND bookable_tours.priceEur <= 1500                                  -- maxPriceEur
  AND EXISTS (SELECT type FROM travel_types                            -- travelTypes
              WHERE travel_types.travelId = travels.id AND travel_types.type IN ('Beach Life'))
  AND travels.physicalRating IN ('LOW', 'MEDIUM')                      -- maxPhysical
  AND bookable_tours.ageBand = '25-35'                                 -- ageBand
  AND travels.moodParty >= 60                                          -- moods, party as a filter
ORDER BY travels.moodRelax + travels.moodParty DESC,                   -- moods, every one named
         bookable_tours.startingDate ASC,
         bookable_tours.id ASC
```

That filter finds nothing, so it shows the ladder too. `findTrips` reads the distinct destinations and continents once, then runs the query again after widening the dates to 24 November to 7 January with a return by 17 January, again with the budget at 1800, again with the text, activities, styles, length and effort dropped, and again with the party filter turned into ranking. That last one finds 2 trips, Vietnam and Nepal, so the request ran 6 queries and `relaxed` lists 4 steps.

The case's own "I only have 19–24 October" takes 3 queries. The strict search finds nothing, the second query reads the destinations and continents, and the third, with departures from 12 to 31 October and a return by 31 October, finds Greece, Iceland, Denmark, Romania and Morocco.

### What SQLite does with it

`EXPLAIN QUERY PLAN` on the query above:

```text
SCAN tours
SEARCH travels USING INTEGER PRIMARY KEY (rowid=?)
CORRELATED SCALAR SUBQUERY 2
  SEARCH itinerary_days USING INDEX sqlite_autoindex_itinerary_days_1 (travelId=?)
CORRELATED SCALAR SUBQUERY 3
  SEARCH itinerary_days USING INDEX sqlite_autoindex_itinerary_days_1 (travelId=?)
SEARCH travel_types EXISTS USING COVERING INDEX sqlite_autoindex_travel_types_1 (travelId=? AND type=?)
USE TEMP B-TREE FOR ORDER BY
```

SQLite reads the 500 departures once, finds each one's trip by primary key, answers the itinerary and style conditions from the composite primary keys, and sorts what is left. The LIKE patterns start with a wildcard, so no index could serve them and they scan, which is fine at 50 trips and is the reason [choices.md](choices.md#what-ships-first-in-production) puts hybrid search first for production. One `findTrips` takes 0.2 to 0.7 ms on my machine, averaged over 50 runs and including the ladder's 3 queries for the October example, against about 2.4 s at the median for a whole assistant turn, so the time goes to the model.

## A search from the bar

The page runs this with an empty filter when it mounts, and again whenever the user submits the bar or removes a chip.

```mermaid
sequenceDiagram
  autonumber
  actor U as User
  participant P as Page<br/>search/bar.vue, chips
  participant S as $search store
  participant R as POST /api/search<br/>server/api/search.post.ts
  participant F as findTrips and matchTrips<br/>server/utils/search.ts
  participant L as ladder<br/>server/utils/relax.ts
  participant D as SQLite<br/>read-only

  U->>P: types "beach", picks 1 to 14 December, submits
  P->>S: submitBar({ text, from, to })
  S->>S: Bar.next keeps the other fields and changes the text only when the user changed it, removing it when the bar is empty
  S->>S: dates the user changed set departure and returnBy = to, and dates left as shown keep both as they were
  S->>S: status = loading
  S->>R: POST { filter }
  R->>D: SELECT DISTINCT destination FROM travels
  R->>D: SELECT DISTINCT type FROM travel_types
  R->>R: zod parses the body, with destinations and travelTypes as enums of those values
  alt the body fails the schema
    R-->>S: 400
    S->>S: status = failed, and retry sends the same filter again
  end
  R->>F: findTrips({ db, filter, today: TODAY })
  F->>D: SELECT ... FROM bookableTours(today) JOIN travels WHERE one condition per field ORDER BY mood sum, date, id
  D-->>F: one row per bookable departure that passes
  F->>F: groups the rows into trips, in row order
  alt at least one trip
    F-->>R: { filter, results, relaxed: [] }
  else no trip
    F->>D: SELECT DISTINCT destination, continent FROM travels
    loop each step in order, skipping a step that changes nothing
      F->>L: step(current filter, continent of each destination)
      L-->>F: the wider filter and the step
      F->>D: the same SELECT on the wider filter
      D-->>F: rows
      break trips found
        F-->>R: { filter: the user's own, results, relaxed: the steps so far }
      end
    end
  end
  R-->>S: SearchResult as JSON
  S->>S: land: filter, results, relaxed, status = idle
  S-->>P: trip cards with their departures, chips, the relax notice
```

## A turn of the assistant

The route answers with an open stream, and `assistantTurn` writes each event to it as soon as it happens, so the cards change before the reply starts and the reply grows as the model writes it. The eval calls the same `assistantTurn` without the route and reads only what it returns.

```mermaid
sequenceDiagram
  autonumber
  actor U as User
  participant S as $search store
  participant R as POST /api/assistant<br/>server/api/assistant.post.ts
  participant T as assistantTurn<br/>server/utils/assistant.ts
  participant C as Claude Haiku 5.5
  participant F as findTrips
  participant D as SQLite<br/>read-only

  U->>S: ask("only trips with a cooking class")
  S->>S: pushes the user turn, chat = waiting
  S->>R: POST { filter, messages }, each message only its role and text
  R->>D: SELECT DISTINCT destination, then type
  R->>R: zod parses the filter and at least one message
  alt the body fails the schema
    R-->>S: 400, and the store drops the user turn
  end
  R-->>S: 200 text/event-stream, and the stream stays open
  R->>T: assistantTurn({ db, today, filter, messages, emit })
  T->>D: SELECT DISTINCT destination, then type, for the tool schema
  T->>D: SELECT * FROM faqs ORDER BY id
  T->>T: tools update_search with the patch schema and answer_faq with the 50 ids
  T->>T: system = instructions, the 50 FAQs marked for the cache, Today is 2026-10-16
  T->>T: messages, then a system note with the current search
  T->>C: round 1, streamed, effort low, tool_choice auto
  C-->>T: tool_use update_search { set: { activities: ["cooking class"] }, clear: [] }
  T->>T: zod checks the patch against the vocabulary
  alt the patch fails the check
    T->>C: round 2 with a tool_result that is an error and carries zod's message
  else update_search passes
    T->>T: applyPatch: removes the clear fields, then merges set
    T->>F: findTrips(the new filter)
    F->>D: the search SELECT, and the ladder when it finds nothing
    D-->>F: rows
    F-->>T: SearchResult
    T-)R: emit part, then emit results
    R--)S: event part, event results
    S->>S: cards and chips change, chat = streaming
    T->>C: round 2 with a tool_result of the filter, relaxed, the trip count and the first 6 destinations with up to 3 tour ids
  else answer_faq passes
    T-)R: emit part with the article's id, title and url
    R--)S: event part, and the FAQ card shows
    T->>C: round 2 with a tool_result of the article's title
  end
  loop each text delta, in any round
    C-->>T: text
    T->>T: holds back a tail that could still become a :tour node until its closing brace
    T-)R: emit text
    R--)S: event text
    S->>S: the reply grows
  end
  C-->>T: stop_reason end_turn
  Note over T,C: a third round, when one is needed, runs with tool_choice none, so a turn makes at most 3 calls
  opt no update_search ran, as on a FAQ or a question back
    T->>F: findTrips(the filter the turn started with)
  end
  T-->>R: { turn: { filter, results, relaxed, parts, reply }, usage }
  R--)S: event done with the turn, without usage, then the stream closes
  S->>S: lands the turn, chat = idle
  S-->>U: the reply, with a card only for a :tour node whose tour is in results
  opt assistantTurn throws
    R->>R: logs the error
    R--)S: event failed
    S->>S: keeps what arrived if any event came first, otherwise drops the user turn
  end
```

The model reads the user's own filter, dates and budget included, but never a trip's title or a departure's price or dates. The tool result gives it destinations and tour ids only, so the only way its reply can show a trip is a `:tour` node, and the page renders that node only when the tour is in the results `findTrips` returned, which are bookable by construction.

## Building the database

```mermaid
sequenceDiagram
  autonumber
  actor Dev as pnpm dev or pnpm db:migrate
  participant M as migrate<br/>server/db/migrate.ts
  participant H as loadSamples<br/>20261125004008_samples/before.ts
  participant J as samples/*.json
  participant D as SQLite<br/>.data/weroad.db

  Dev->>D: creates .data and opens the file read-write
  Dev->>M: migrate(client)
  M->>M: readMigrationFiles: 20261125004007_schema, 20261125004008_samples
  M->>D: applies the migrations before the hook's own: CREATE TABLE for all 5, CREATE INDEX tours_travel_id
  M->>D: SELECT 1 FROM __drizzle_migrations WHERE name = 20261125004008_samples
  alt already recorded
    M->>M: skips the hook, so the samples never load twice
  else first run
    M->>H: imports before.ts and runs it in one transaction
    H->>J: reads trips.json and faqs.json
    H->>H: zod parses both, fills the 15 empty continents and throws on a country with no continent
    H->>D: INSERT 50 travels, 91 travel_types, 392 itinerary_days, 500 tours, 50 faqs, with foreign keys checked
  end
  M->>D: applies every migration, and the samples migration's own SQL is SELECT 1
  Dev->>D: closes the file
  Note over D: the server opens the same file with readOnly true
```

A hook runs after only the migrations before it, so it writes into the schema of its own time, and a later migration that changes a table runs after the rows are in. [migrate.ts](../server/db/migrate.ts) calls Drizzle's internal `migrateSync` to stop before the hook's migration, which [choices.md](choices.md#migratesync-a-drizzle-internal) explains, and [its test](../server/db/migrate.test.ts) migrates twice and checks the counts and the continents.
