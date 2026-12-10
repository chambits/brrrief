# Collecting a day's brief

These are the steps a Claude routine (or a person) follows to write one day's data file. Everything
team-specific comes from `brrrief.config.json`; nothing in this file names a team. A team that wants a
rule to work differently writes that rule in `collector/LOCAL.md`, which overrides this file.

The output is `data/YYYY-MM-DD.json`, where the date is the day the brief is presented. Its shape is
`src/recap/schema.ts`. The page's wording and rules are code; this step only supplies facts and
short summaries.

## Before you start

- Read `brrrief.config.json` and the newest file in `data/` (the previous brief).
- The activity window runs from the previous brief's run to this one, so every change lands in
  exactly one brief and nothing done this morning waits a day:
  - It starts at `period.until` in the newest file in `data/` dated before today. If that file has
    no `period.until` (it was written before this rule), start at 00:00 in the team's time zone
    (`timeZone` in the config) on the previous working day.
  - It ends now, when this run starts. Note the time once and use it for every step.
  - A run that failed leaves no file, so the next run simply covers the gap.
  - Write the window as `period.since` and `period.until` (full ISO times with offset, e.g.
    `2026-12-04T07:30:00+01:00`), and their dates in the team's time zone as `period.from` and
    `period.to`.
- Search Jira and GitHub with the exact times, not whole days. Jira takes `"yyyy/MM/dd HH:mm"`
  in the account's time zone; GitHub search takes ISO times, e.g. `merged:>=2026-12-03T07:30:00+01:00`.
- Ask Jira only for the fields each step names. A search that returns whole issues, or the open
  backlog, is far too large to read. Never list the backlog; count it.

## 1. What moved

Two sources, joined on the ticket key at the start of each pull request title.

**GitHub** (every repo in `github.repos`):

- Pull requests created inside the window. Their count is `totals.prsOpened`.
- Pull requests merged inside the window, whenever they were created. Their count is
  `totals.prsMerged`.
- Open pull requests whose review asks for changes. These become `alerts` of kind
  `changes_requested`, with `prNumber`.

**Jira**: issues in the project whose status changed inside the window. Fields: summary, status,
assignee, issuetype, parent.

Building the rows:

- A pull request's row belongs to its author, matched through `people[].github`. A Jira change
  with no pull request belongs to the assignee. The same ticket can appear under two people when
  both had a pull request on it.
- Skip the ignored issue types. People not in `people` are left out.
- `state`: a ticket that reached a done status is `done`; a merged pull request is `merged`; a
  pull request opened and still open is `opened`, or `in_review` once the ticket is in a review
  status. Use `statuses.itemState` for the team's own status name (`statusLabel`).
- At most `rowsPerPerson` rows each, and at most two tickets in a row. On a busy day, put related
  tickets in one row. Give each of those tickets its own `summary` as well, and make the row's
  `summary` one line for the whole row, without semicolons. Several pull requests for one ticket
  are one row.
- `summary` is one line of about 60 characters, written as the outcome ("login works again
  for…"), not the title. No names in it.
- A person with nothing that moved still appears, with an empty `items` list.

## 2. New tickets

Search: issues created inside the window. Fields: summary, reporter.

Group them by reporter into at most four groups, each with one summary line. `totals.ticketsCreated`
must equal the number of keys listed.

## 3. Reviews

The team marks "please review this" on the board. `reviews` lists every ticket that is in one of
`statuses.waitingForReview` right now, whatever day it got there.

Search: issues in those statuses. Fields: summary, status, assignee.

- `authorId` is the author of the ticket's open pull request (matched on the ticket key in the
  title). If there is no pull request, or its author is not in `people`, leave it out.
- `reviewerId` is the Jira assignee, when that is somebody other than the author. A ticket that is
  unassigned, or still assigned to its author, has no `reviewerId`: nobody has taken it yet.
- `waitingDays` counts working days. Find the day the ticket last entered the first status in
  `statuses.waitingForReview` (from the issue's history; moving on to "In Review" does not restart
  the clock). Count whole working days from that moment to now: 0 if it is less than one working
  day, 1 if it is one or more, and so on. Weekends do not count.
- `summary` follows the same rule as a row's summary.
- A ticket that moves on to a status outside `statuses.waitingForReview`, such as an approved
  one, leaves the list.

### Each person's own lists

The same queue is also written out per person, for their own step. Use first names, as in `people`.

- `toReview`: tickets where this person is the reviewer. `{ key, title, author, workingDays }`.
- `waiting`: this person's own pull requests still waiting. `{ key, title, state, workingDays }`,
  where `state` is `no-reviewer` or `in-review`.
- A ticket with changes requested is back with its author, so it is in neither list.
- `title` is a short name for the change, in sentence case. It is never cut on the page, so it has
  a hard limit: 40 characters for `waiting`, and 40 characters for `toReview` once
  ` · <author>'s PR` is added to it. `npm test` fails when one is longer; shorten it and rerun.
- `workingDays` is the same count as `waitingDays` above.
- `unblocks` (in `toReview`, and in each `reviewedFor` and `reviewedBy` entry below): how many
  unfinished tickets this ticket has a "blocks" link to. Leave it out when that is none, and when
  the ticket itself was closed without work, since closing it frees nothing.

Unblocked, in both directions, from GitHub: the reviews submitted inside the window that approve or
request changes. Comments alone do not count, and neither does a review of one's own pull request.

- `reviewedFor`: one entry for each one this person submitted, naming the author.
- `reviewedBy`: one entry for each one somebody else submitted on this person's pull request,
  naming the reviewer.
- Each entry is `{ name, key, verdict, merged, withinADay }`:
  - `verdict`: `approved` or `changes-requested`.
  - `merged`: true when the pull request was merged after this review.
  - `withinADay`: true when the review was submitted within one working day of the pull request
    being opened or marked ready for review.
- Every review therefore appears twice: on the reviewer's step and on the author's.
- One entry per review. No counts or totals anywhere: review work is shown, never ranked.
- Facts only. The page states what the tracker recorded and never says anyone thanked anyone.
- Write all four lists for every person, empty when there is nothing.

`reviewsGiven` stays as an empty list; `reviewedFor` replaces it.

## 4. The ice

A ticket is **stuck** when it is in an `active` status and its status has not changed for
`ice.stuckAfterDays` days or more.

A ticket is a **blocker** when it is unfinished, has not moved for that long, and has a "blocks"
link to a ticket that is in an `active` status. A backlog ticket that blocks another backlog ticket
is not a blocker: nobody is waiting on it yet.

- `daysStale` is the number of days since the ticket's last status change, so it always matches
  `frozeOn`. Comments, edits and reassignments do not reset it. Leave `frozenOverflow` empty.
- List every ticket in the ice in `frozen`, blockers first, then oldest first. The page
  decides how many fit on the screen; it groups tickets, so it needs all of them.
- `frozeOn` is the date of the ticket's last status change, the day its clock started.
- `pr` is the ticket's open pull request (matched on the key at the start of the title), or `null`
  when it has none:
  - `number`: the pull request number.
  - `state`: `waiting-review` when nobody has reviewed it yet; `open-comments` when a review left
    comments that are still unresolved, with their count in `openComments`; otherwise `none`.
- Leave `assigneeId` out when the ticket is unassigned. The page never shows who it is.
- A ticket that is both stuck and a blocker is listed once, as a blocker.
- `change` is `new` when the ticket was not in the previous brief's ice, and `thicker` when its
  tier went up since then (tiers start at 7, 14, 30 and 60 days).
- `thawed` is every ticket that was in the previous brief's ice and is not in this one, except
  tickets that left by being closed without work (a status in `statuses.closedWithoutWork`).
  Those are not thawed: leave them out of `thawed` entirely.

### About to freeze

`freezingSoon` lists tickets that are not in the ice yet but will be within the next three working
days: an `active` status, and a last status change four to six days before the brief's date, or
long enough ago that the seven days run out on one of those working days. `freezesOn` is the date
of that last status change plus `ice.stuckAfterDays` days. A ticket already in the ice is not
listed.

## 5. Parked

- `on_hold`: every ticket in an on-hold status, with the assignee's first name.
- `waiting_todo`: tickets in a `statuses.todo` status (picked for work, not started) for more than
  `backlogWaitingDays`: the count plus the five oldest. The open backlog is not part of this.
- `nudge`: one or two sentences on what stands out, such as tickets on hold the longest or an
  on-hold ticket that blocks others.

## 6. Came back

`alerts` lists tickets that left a done status inside the window and are still not done. A ticket
that was reopened and closed again the same day is not listed.

## 7. Totals and the boss

- `totals.ticketsDone` counts tickets that reached a `done` status inside the window. Tickets
  closed without work are not counted.
- `boss.healthNow` is the number of tickets in the ice. `healthPrevious` is the previous brief's.
  `clearedThisSeason` grows by the number thawed.
- The boss's season is one working week. In the first brief of a week (usually Monday's), set
  `healthStart` to that brief's `healthNow` and `clearedThisSeason` to the number thawed in it.
  Every other brief that week copies `healthStart` from the previous brief, minus the number of
  ice tickets closed without work since then (see `thawed`), so a rejected ticket counts as if it
  had never been in the ice. The page shows how much of `healthStart` is left, so a wrong
  `healthStart` makes the whole week's picture wrong.

## 8. Avatars people chose

Teammates pick their own avatar in the brief itself, and the page keeps each choice in the
artifact's database. Before rendering, read the `avatars` collection of the team's artifact. For
every document whose id is a `personId` in `people` and whose `set` equals `avatars.set` in the
config, write its `options` under that id in `data/avatars.json`. Leave the "*" entry alone. The
render keeps only options the set really offers, so copy them as they are.

## 9. Check, render, publish

1. `npm test` must pass. It validates every file in `data/`.
2. `node scripts/render.mjs <out.html>` writes the page.
3. Publish the page to the team's artifact link, replacing the previous day.
4. Commit the new data file.

If any step fails, stop and leave the previous brief in place. Report what failed.
