# Contributing to Brrrief

Thanks for helping. Bug reports, fixes, new trackers and chats, and better docs are all welcome.

## Keep real team data out

Brrrief runs on your team's tickets, so it is easy to leak them by accident.

- Never paste real ticket keys, summaries, names or Jira addresses into an issue or pull request.
  Use the demo team, or replace them with invented ones.
- Make your change on a branch without `brrrief.config.json` and `data/`. The pull request should
  only touch code, docs, tests and the invented fixtures in `src/recap/fixtures/`.

## Get it running

```sh
npm ci
npm run dev   # the website and demo at http://localhost:3000/demo
```

[`docs/how-it-works.md`](docs/how-it-works.md) explains the pipeline and says where things are.

## Before you open a pull request

Run the same checks as CI:

```sh
npm run check-config
npm run lint
npm run typecheck
npm test
npm run build
```

If you changed the page, open `/demo` and check each step at 1280×720 and at phone width.

## What a change has to keep

The page is read aloud in front of the whole team, so these rules are not up for trade-offs:

- **One screen per step.** Every step fits 1280×720 without scrolling.
- **No blame.** Today and the ice never name a person. No rankings, review counts or leaderboards.
- **Every number is backed by tickets.** A total the page cannot list ticket by ticket is left out.
- **Fails safe.** Bad data fails the tests and leaves the last good brief in place.

For a large change, such as a new tracker, open an issue first so we can agree on the shape before
you build it. [Extending it](docs/how-it-works.md#extending-it) shows where each kind of change goes.

## Pull requests

- Keep each one to a single change, with a title that says what it does. Pull requests are
  squash-merged, so the title becomes the commit summary: follow the rules below.
- Add or update tests for page rules (`src/recap/view.ts`) and the schema.
- By contributing, you agree that your work is released under the [MIT licence](LICENSE).

## Commit messages

Write the summary as a short instruction, the way the history already reads:

```
Keep the Unblocked card's tags clear of the ticket's underline

When the tags wrapped below the key there was no row gap, so they sat on
its underline.
```

- **Summary:** imperative ("Add", "Fix", "Keep", not "Added" or "Fixes"), a capital first letter,
  no full stop, and 72 characters or fewer.
- **Body:** after a blank line, say why the change is needed when the summary doesn't. Wrap at 72.
- **One change per commit.** A fix and an unrelated tidy-up are two commits.
- No prefixes such as `feat:` or `fix:`. Brrrief isn't versioned yet, so they would add rules
  without adding anything.
