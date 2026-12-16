# Contribute

> Clone, test, and open a pull request without an extra install.

## Five minutes

1. Install Node.js 20 or newer.
2. Clone `https://github.com/shahvatsalofficial/IncidentSutra-AI.git`.
3. Run `npm test`.
4. Change one thing and add a test.
5. Run `npm run check`.
6. Open a pull request. The form asks you to confirm the sample is synthetic.

`npm run check` runs the tests, skill sync, the website, the FAQ, the claims ledger, the integrity manifest and the schema lock.

## What to open

Use the bug or feature form. Include the package version, the operating system and the Node version. Tick the box that the sample has no customer data, tokens or real logs.

Security reports go to [private advisories](https://github.com/shahvatsalofficial/IncidentSutra-AI/security/advisories/new), not a public issue.

## Release notes

Notes live in `CHANGELOG.md`. `npm run release:prepare` dates the unreleased section and is the only version bump. A tag push publishes npm. This repo does not use a second release bot.

## Starter work for people

These need a person. Code in this release does not close them.

- Read one draft catalog (Hindi, Spanish, Portuguese, Japanese or German) and say what is wrong.
- Read the FAQ and note any sentence a non-engineer cannot follow. That review has not been run.
- Upload the GitHub social preview in the repository settings from `docs/brand/png/github-social-preview-1280x640.png`. The file is in the repo. The setting is not.
- Publish the shahvatsal.com page from `docs/website-brief.md`. The page is not live. This site does not link it.
- Schedule an independent review of `packages/connectors`. None is recorded. No budget is assigned.
- Answer the OpenSSF Best Practices badge questions yourself. OpenSSF Gold is not claimed, and this repository does not display that badge.
