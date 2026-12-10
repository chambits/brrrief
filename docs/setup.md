# Setting up Brrrief for your team

This guide takes a team from a fresh fork to a brief that arrives every working morning. Allow about
an hour. You need:

- a Jira Cloud project and one or more GitHub repositories;
- a Claude plan that includes Claude Code routines and artifacts;
- Node.js 22 or later.

## 1. Fork the repository, privately

Your fork will hold your team's names and ticket summaries in `data/`, so it must be private. A
GitHub fork of a public repository is always public, so make a private copy instead:

```sh
git clone https://github.com/chambits/brrrief.git brrrief-myteam
cd brrrief-myteam
git remote rename origin upstream
git remote add origin <your new private repository>
git push -u origin main
```

Later, `git pull upstream main` brings in new versions.

Check that it runs before changing anything:

```sh
npm ci
npm test
npm run dev    # then open http://localhost:3000/demo
```

## 2. Describe your team

Copy the example config and edit it:

```sh
cp brrrief.config.example.json brrrief.config.json
```

The [README](../README.md#configuration) lists every key. The ones that need care:

- **`people`.** `jiraName` is the person's display name in Jira and `github` is their GitHub login.
  `personId` can be anything short and stable, such as `p-nadia`. A person missing from this list is
  left out of the brief.
- **`statuses`.** Put every status of your board in one of `backlog`, `onHold`, `active` or `done`,
  spelled exactly as in Jira. A ticket can only freeze in an `active` status.
- **`statuses.waitingForReview`.** The statuses that mean "please review this". The first one starts
  the waiting clock.
- **`statuses.itemState`.** How each status appears on a person's step. `state` is one of `done`,
  `merged`, `opened`, `in_progress`, `in_review` or `reopened`; `statusLabel` shows your own name
  for it.
- **`timeZone`.** An IANA name such as `Europe/Lisbon`.

Then check it:

```sh
npm run check-config
```

It reports mistakes, such as a status listed in two groups, and warns about things that work but
may not be what you meant, such as a teammate with no GitHub login. Leave `artifact.url` for step 3;
the check will remind you.

## 3. Create the artifact

The brief is published to one private Claude artifact, and the link stays the same every day.

1. Open Claude Code in your fork and render the demo: `node scripts/render.mjs /tmp/brief.html`.
2. Ask Claude to publish that file as a private artifact **with the database capability**. The
   database is where teammates' avatar choices are kept.
3. Put the artifact's link in `artifact.url`, then share the artifact with your team.

The page is one HTML file with no dependencies, so any static host works too. In that case leave
`artifact.url` as a link to wherever you host it, and replace step 8 of
[`collector/ROUTINE.md`](../collector/ROUTINE.md) with your own upload.

## 4. Optional: a message in the team chat

By default the routine only publishes the brief. To also get a morning message in Google Chat or
Slack, with the day's forecast and a button to the brief:

1. Create an incoming webhook for the channel.
   - **Google Chat:** in the space, open **Apps & integrations → Webhooks** and add one.
   - **Slack:** create a Slack app with **Incoming Webhooks** turned on, and add a webhook for the
     channel.

   Name it Brrrief; `public/brrrief-mark.png` works as its picture.
2. Keep the address secret: anyone who has it can post to the channel. Never commit it or paste it
   into a chat or a document.
3. In the config, set `chat.enabled` to `true` and `chat.kind` to `google-chat` or `slack`. You will
   give the address to the routine in step 5 as `BRRRIEF_CHAT_WEBHOOK`.

To see the message without sending it: `node scripts/chat.mjs --dry`.

## 5. Create the routine

At [claude.ai/code/routines](https://claude.ai/code/routines), create a routine with:

| Setting | Value |
| --- | --- |
| Repository | Your private fork, with permission to push |
| Prompt | `Follow collector/ROUTINE.md in this repository.` |
| Schedule | Working days, shortly before your standup |
| Connectors | Atlassian, signed in as someone who can read the project |
| Environment | One that can reach GitHub and has `BRRRIEF_CHAT_WEBHOOK` set, if you use chat |

The routine reads pull requests with the `gh` CLI, so its environment needs GitHub access to the
repositories in `github.repos`. Without it the brief still works from Jira alone, and says so.

Commit and push your config, then run the routine once by hand and read its final report. It lists
each step as worked, skipped or failed.

The routine can run more than once a day, for example again just before standup. Each run covers
the time since the previous one, so nothing is counted twice, and the chat message is posted only once.

## Changing a rule for your team

To make the collector work differently for your team, for example to count each brief from a
different moment, don't edit `collector/COLLECT.md`. Write the rule in a new file,
`collector/LOCAL.md`, and commit it in your private copy. The routine reads it after COLLECT.md and
follows it where the two differ. Because the public repository never has that file, `git pull
upstream main` keeps working without conflicts.

## When something goes wrong

- **The tests fail in the routine.** The routine stops and yesterday's brief stays up. Its report
  shows the failing rule; most often a title is too long or a count does not match its list.
- **A person is missing, or nothing ever freezes.** Run `npm run check-config`, then compare the
  names and statuses in the config with Jira's spelling. The check cannot see your Jira board, so
  a misspelled status still passes.
- **The chat message did not arrive.** Run `node scripts/chat.mjs --dry` to see it, and check that
  `chat.enabled` is on, `chat.kind` matches the webhook, and the routine's environment has
  `BRRRIEF_CHAT_WEBHOOK`.

## Keeping your data private

- Keep `brrrief.config.json` and `data/` in your private repository only.
- If you want to contribute a change back, make it on a branch that has neither.
- The website in `src/app/` only ever shows the invented demo team, so it is safe to deploy.
