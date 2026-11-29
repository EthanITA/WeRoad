# AI full stack hiring test

## Run it

An assistant beside WeRoad's search page, built on Nuxt and SQLite. It needs Node 24 or later and pnpm, and `corepack enable` picks the pnpm version `package.json` pins.

```sh
pnpm install --frozen-lockfile
cp .env.example .env   # then put your Anthropic key after ANTHROPIC_API_KEY=
pnpm dev               # migrates the database, then serves http://localhost:3000
pnpm test              # server, eval-case and component tests
pnpm eval              # runs evals/cases through the assistant, needs the key
```

`pnpm eval` costs about $0.19 on Haiku 5.5, which is both modes and writes a report into `evals/reports/`. `--runs 1 --case <name>` runs one case once, for a quick check.

The first `pnpm dev` creates `.data/weroad.db` from `samples/*.json`. The search works without a key, and the assistant and `pnpm eval` need it. Today is pinned to 16 October 2026, the date of the export, so the case's own "19–24 October" example has trips to show, and `TODAY=2026-11-25 pnpm dev` moves it. In dev, `/search?fixture` shows one canned assistant turn without calling the model.

`docs/choices.md` explains what I built, what I left out and why, and `docs/system-design.md` shows the tables and why they look that way, the SQL each filter becomes and the path of a request in sequence diagrams. `CLAUDE.md` holds the repo's rules and `.claude/agents/` the subagents the build used.

## Use case

WeRoad sells small-group trips. Users find them on a search page: a free-text bar, dates, filters and a list of results. Many users don't know yet what they want, and a good share of text searches return nothing even when matching trips exist.

Build an assistant that lives on the search page and helps the user get to a trip they want to book.

The problem is deliberately bigger than what you can build. We want to see what you choose to build, what you leave out, and why.

## Requirements

- The assistant starts from the user's current search (text, dates, filters).
- The user can refine the search in natural language over several turns (e.g. "only trips with a cooking class", "I only have 19–24 October").
- Sold-out departures are never shown.
- Zero results is not a dead end: the assistant proposes the closest options.

Real integrations, auth and a polished UI are not requirements.

## Data

The samples folder contains 50 trips, 10 departures each (dates, price, status, seats left) and 50 FAQs. Values are fake. Some departure dates are already in the past: feel free to change them if you need to.

## Tech stack

Your choice: any language, framework, model and provider.

Using AI coding tools is encouraged. During the call we expect you to own the repo and its choices, not every line.

## Deliverables

1. A repo with a working prototype and instructions to run it. A deployed link we can open is welcome.
2. A short document explaining your choices.
3. Your AI workflow kept visible: agent configs (AGENTS.md, CLAUDE.md, skills, subagent prompts), prompts and the commit history.
4. A 60-minute call with us: you demo the prototype, make a small change live with your own setup, then we discuss your choices.

## Evaluation points

- AI-assisted development: how you build with AI tools: workflow, the context you give the agents, how you check their output.
- AI stack: model choice, prompt and tool design, how you measure quality, cost and latency.
- Product: does it solve the user's problem? What did you build, and what did you leave out?
- Ownership: scope and trade-offs, what you would ship first, how you would measure its impact.
- Engineering & architecture: structure, code quality, readability, tests where they matter.
