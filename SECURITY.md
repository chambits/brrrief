# Security

## Reporting a problem

Please don't open a public issue for a security problem. Report it privately through
[GitHub's vulnerability reporting](https://github.com/chambits/brrrief/security/advisories/new)
instead. You should get a reply within a week.

Only the latest version on `main` is supported.

## What counts

- A way for the published brief, the website or the scripts to expose data they shouldn't.
- A way for a crafted day's file or config to run code or break out of the page.
- A secret, such as a chat webhook, that the code could leak.

Your own team's data is in your private fork, under your control. See
[Keeping your data private](docs/setup.md#keeping-your-data-private).
