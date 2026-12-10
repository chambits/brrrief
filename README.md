# Brrrief

[![CI](https://github.com/chambits/brrrief/actions/workflows/ci.yml/badge.svg)](https://github.com/chambits/brrrief/actions/workflows/ci.yml)
[![MIT licence](https://img.shields.io/badge/licence-MIT-blue.svg)](LICENSE)

**[Website](https://brrrief.xyz)** · **[Live demo](https://brrrief.xyz/demo)** · [Setup guide](docs/setup.md) · [How it works](docs/how-it-works.md)

A daily brief for a software team's standup. It turns yesterday's Jira and GitHub activity into one
page the team steps through together: what is waiting for review, what each person moved, and which
tickets have gone cold.

![The Today step of the demo brief](docs/demo.png)

Tickets that sit still freeze. A ticket with no status change for a week joins **the ice**, and the
ice gets thicker at 14, 30 and 60 days. The team's shared goal each week is to thaw it.

Each teammate gets a step of their own: what waits on them to review, what they moved since the last
brief, and anything of theirs that could use a hand.

![A teammate's step in the demo brief](docs/teammate.png)

- **Built for one shared screen.** Every step fits 1280×720 without scrolling.
- **No blame.** The Today and ice steps never name a person. There are no rankings or review counts.
- **One HTML file.** The brief is a single self-contained page, so it can be hosted anywhere.
- **Fails safe.** A bad day's data fails the tests and leaves the last good brief in place.

## Try the demo

```sh
git clone https://github.com/chambits/brrrief.git
cd brrrief
npm ci
npm run dev
```

Open http://localhost:3000/demo. The demo team and its tickets are invented.

To write the same brief as one HTML file:

```sh
node scripts/render.mjs brief.html
```

## Run it for your team

A scheduled [Claude Code routine](https://claude.ai/code/routines) collects the data each morning,
following the rules in [`collector/COLLECT.md`](collector/COLLECT.md). In short:

1. Fork this repository (keep the fork private: it will hold your team's ticket summaries).
2. Copy `brrrief.config.example.json` to `brrrief.config.json` and describe your team.
3. Create a routine that follows [`collector/ROUTINE.md`](collector/ROUTINE.md).

[`docs/setup.md`](docs/setup.md) walks through each step.
[`docs/how-it-works.md`](docs/how-it-works.md) explains the pipeline and the ideas behind the page.

## Configuration

`brrrief.config.json` describes one team. Without it, the code falls back to
`brrrief.config.example.json`. `npm run check-config` reports mistakes in it.

| Key | What it is |
| --- | --- |
| `workspaceId` | A short id for the team, written into each day's file |
| `timeZone` | The team's time zone, e.g. `Europe/Lisbon`. Decides the brief's date |
| `jira.site`, `jira.project` | The Jira site and project to read |
| `jira.ignoreIssueTypes` | Issue types left out of the brief, e.g. `Epic` |
| `github.repos` | Repositories to read pull requests from, as `owner/name` |
| `statuses.backlog`, `onHold`, `active`, `done` | Your board's status names, by group |
| `statuses.todo` | Statuses for work that is picked but not started |
| `statuses.closedWithoutWork` | Statuses that close a ticket without work, e.g. `Won't Do` |
| `statuses.waitingForReview` | Statuses that mean "please review this", first one first |
| `statuses.itemState` | How each status is shown on a person's step, with an optional label |
| `ice.stuckAfterDays` | Days without a status change before a ticket joins the ice (7) |
| `backlogWaitingDays` | Days in a `todo` status before a ticket counts as waiting (14) |
| `rowsPerPerson` | The most rows one person's step shows |
| `artifact.url` | The link the brief is published to |
| `chat.enabled` | `true` to also post a morning message to the team chat. Off by default |
| `chat.kind` | Which chat: `google-chat` (the default) or `slack` |
| `avatars.set` | The avatar set; `voxel-art` is the one included |
| `people` | Each teammate: `personId`, `name`, `role`, `jiraName`, `github` |

## Environment variables

All are optional. The demo and the tests need none.

| Variable | Used for |
| --- | --- |
| `BRRRIEF_CHAT_WEBHOOK` | A Google Chat or Slack webhook address. `scripts/chat.mjs` posts the morning message to it when `chat.enabled` is on. Treat it as a secret: anyone who has it can post to the space |
| `NEXT_PUBLIC_SITE_URL` | The website's address, for its metadata and sitemap |

## Commands

```sh
npm run dev        # the website and demo at http://localhost:3000
npm test           # schema rules, page rules, the config, and every file in data/
npm run check-config   # what is wrong with brrrief.config.json, if anything
npm run lint
npm run typecheck
npm run build
node scripts/render.mjs <out.html> [YYYY-MM-DD]   # one day's brief as a single file
node scripts/chat.mjs --dry                        # print the chat message without sending it
```

## What is supported today

- **Tracker:** Jira. **Code host:** GitHub. **Chat:** Google Chat or Slack.
- **Collector:** a Claude Code routine with the Atlassian connector.

Each of these sits on one side of the day's JSON file, so another can be added without touching the
rest. See [Extending it](docs/how-it-works.md#extending-it).

## Contributing

Bug reports, fixes and new trackers or chats are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md)
first: it covers the checks to run, the page rules every change keeps, and how to keep real team
data out of issues and pull requests. Report security problems privately, as
[SECURITY.md](SECURITY.md) describes.

## Licence

[MIT](LICENSE)
