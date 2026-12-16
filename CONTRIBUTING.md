# Contributing

Created by Vatsal Shah. Thank you for helping. AI coding tools follow `AGENTS.md`; releases follow `docs/RELEASE.md`.

## Five minutes to a pull request

1. Install Node.js 20 or newer. No other install step. The package has zero dependencies.
2. `git clone https://github.com/shahvatsalofficial/IncidentSutra-AI.git` and `cd IncidentSutra-AI`.
3. `npm test`. That is the same suite CI runs.
4. Change one thing. Add or update a test.
5. `npm run check`. It runs tests, skill sync, the website, the FAQ, the claims ledger, the integrity manifest and the schema lock.
6. Open a pull request. The form asks you to confirm the sample is synthetic.

`npm run check` fails when generated files drift, a claim has no evidence file, or a schema file changes without a schema id bump. Do not add a second release bot. Notes come from `CHANGELOG.md`, and `npm run release:prepare` dates that section. Tag push is the only publish path.

1. Open a focused issue with a **synthetic** reproduction (never real logs, tokens or customer data).
2. Write a failing test first. Core logic needs a unit test; security-relevant changes need a negative test.
3. Run `npm run check` (tests, generated skills in sync, website in sync) on Node 20, 22 or 24.
4. Preserve defaults: offline, read-only, no API key, zero dependencies, hypotheses unconfirmed, missing data unknown.
5. Skills and the agent catalogue are generated: edit `scripts/build-skills.mjs`, then run `npm run build:skills`. Website HTML is generated: run `npm run build:docs`.
6. Do not add claims you cannot demonstrate. The audit scans documents for unqualified overclaims.

By contributing you agree your work is licensed under Apache-2.0 and you keep your attribution.
