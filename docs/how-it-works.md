# How Brrrief works

Brrrief turns a team's day in Jira and GitHub into one page the team reads together at standup. An
AI collector gathers the facts into a JSON file, code checks that file and decides what the page
shows, and a render step writes one self-contained HTML page.

```
 Sources          Collect               Contract             View + render          Publish
 Jira      ──►  Claude follows   ──►  data/<date>.json  ──►  buildView()      ──►  one HTML file
 GitHub         collector/COLLECT.md   checked by            render.mjs            + chat message
                                       src/recap/schema.ts
```

The JSON file is the contract between the two halves. Everything left of it is gathering; everything
right of it is plain, tested code that never calls an outside service.

## 1. Collect

A scheduled Claude routine follows [`collector/ROUTINE.md`](../collector/ROUTINE.md), which points it
at [`collector/COLLECT.md`](../collector/COLLECT.md). COLLECT.md is the rulebook: which tickets count
as moved, stuck or new, how to write each summary, and how to fill every field.

- **Inputs:** the Jira project and GitHub repositories named in `brrrief.config.json`, read through
  the routine's connectors and the `gh` CLI.
- **Window:** from the previous brief's run to this one (`period.since` to `period.until`), so every
  change lands in exactly one brief, even with two runs a day.
- **Writing:** summaries describe the outcome ("login works again for…"), not the ticket title, and
  never name a person.
- **Team settings** (people, roles, status names, time zone, thresholds) all come from the config. COLLECT.md
  names no team.

Because the collector follows written rules instead of calling APIs in code, supporting a new tracker
mostly means writing new rules for it, not a new integration.

## 2. Validate

[`src/recap/schema.ts`](../src/recap/schema.ts) defines the recap document with Zod, plus rules that
catch a collector's mistakes:

- the number of new tickets matches the tickets listed;
- a ticket is in the ice once, and never both frozen and thawed;
- the boss's health equals the number of tickets in the ice;
- a review's author is not its reviewer;
- a ticket about to freeze is not already frozen.

`npm test` checks every file in `data/`. The routine stops if the tests fail, so a bad day never
replaces the last good brief.

## 3. View

[`src/recap/view.ts`](../src/recap/view.ts) holds every page rule in one pure function,
`buildView(recap, previousDate)`. It decides what Today shows, how the ice is ordered and grouped,
which notes a ticket gets, and how the boss's mood is worded. Components only lay out what it returns.

Keeping the rules here means they are unit-tested ([`view.test.ts`](../src/recap/view.test.ts))
against invented fixtures in [`src/recap/fixtures/`](../src/recap/fixtures/).

## 4. Render

`node scripts/render.mjs <out.html> [date]` renders the newest (or given) day to one HTML file with
all CSS, images and script inlined.

- The page is React, rendered on the server through Vite ([`scripts/page.tsx`](../scripts/page.tsx));
  nothing is served.
- Only two small pieces run in the browser: the step navigation
  ([`scripts/stepper.js`](../scripts/stepper.js)) and the avatar picker
  ([`scripts/client/picker.ts`](../scripts/client/picker.ts)).
- The page is a series of steps: **Today**, one step per teammate, **The ice**, then **New &
  parked**.

## 5. Publish

The reference setup publishes the HTML as a private Claude artifact. When `chat.enabled` is on, it
also posts a short message linking to it, to Google Chat or Slack
([`scripts/chat.mjs`](../scripts/chat.mjs)). What the message says is decided once, in
[`src/chat/outline.ts`](../src/chat/outline.ts); each chat has a small formatter beside it. The
webhook address comes from `BRRRIEF_CHAT_WEBHOOK` and is never printed.

The HTML file has no dependencies, so any static host works as well.

## The website

The Next.js app in `src/app/` is the public site: a landing page and `/demo`, both built from the
invented fixtures. It never reads a team's real data.

## Key ideas

- **The ice.** A ticket is *stuck* when it sits in an active status with no status change for
  7 days or more. It is a *blocker* when it is stuck and blocks active work. Comments and edits don't
  reset the clock; only moving the ticket does.
- **Tiers.** Ice gets thicker at 7, 14, 30 and 60 days ([`src/ice/tiers.ts`](../src/ice/tiers.ts) is
  the only place tier colours are set).
- **Thawed.** A ticket that left the ice since the last brief because it moved on. A ticket closed
  without work (for example, rejected) is not a thaw.
- **The boss: the long winter.** The team's shared opponent is everything in the ice. A season is
  one working week: the first brief of the week sets the starting ice, and the cube on Today shows how
  much of it is left.
- **About to freeze.** Tickets that will join the ice within three working days unless they move.
- **Review first.** Each person's step opens with what waits on them to review, their own pull
  requests waiting on others, and yesterday's reviews in both directions.
- **Parked.** Work set aside on purpose (on hold, or picked but not started). It is shown, but never
  counted against the team.

## Design rules

- **Built for one shared screen.** Every step fits 1280×720 without scrolling, and the page also
  works on a phone.
- **No blame.** Today and the ice never name a person. There are no rankings, no review counts and
  no leaderboards.
- **Fails safe.** A collector mistake fails the tests and leaves yesterday's brief in place.
- **One place per rule.** Page rules live in `view.ts`, collection rules in COLLECT.md, tier
  thresholds in `tiers.ts`.

## Where things are

| Path | What it is |
| --- | --- |
| `collector/` | The collector's rulebook and the routine's steps |
| `brrrief.config.json` | The team: people, roles, Jira project, repositories, statuses, thresholds. Without it, `brrrief.config.example.json` is used |
| `data/` | One recap per day, plus each person's avatar choices. Absent in a fresh clone |
| `src/recap/` | Schema, page rules, loaders, fixtures and their tests |
| `src/components/` | The page's components |
| `src/ice/` | Ice tiers |
| `src/config.ts`, `src/config-check.ts` | Reading the config, and the checks behind `npm run check-config` |
| `src/chat/` | The chat message: its outline, and a formatter per chat |
| `scripts/` | Render and chat scripts, and the browser-side pieces |
| `src/app/` | The public website |

## Extending it

Each layer meets the next only through the recap JSON, so most extensions stay on one side of it:

- **A new tracker or code host** (Linear, GitLab): new collection rules that produce the same JSON.
- **A new chat** (Teams, Discord): one formatter next to `src/chat/slack.ts` and one line in
  `src/chat/kinds.ts`. The outline it formats stays the same.
- **A new runner** (GitHub Actions, your own server): anything that can follow the routine's steps
  and run `npm test` and `render.mjs`.
- **A new page rule:** change `view.ts` and its tests; the schema changes only if new facts are
  needed.
- **One team's own collection rule:** write it in `collector/LOCAL.md` in that team's copy. It
  overrides COLLECT.md, and since the public repository has no such file, pulling new versions
  never conflicts with it.
