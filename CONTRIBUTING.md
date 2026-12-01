# Contributing

Created by Vatsal Shah. Thank you for helping. AI coding tools follow `AGENTS.md`; releases follow `docs/RELEASE.md`.

1. Open a focused issue with a **synthetic** reproduction (never real logs, tokens or customer data).
2. Write a failing test first. Core logic needs a unit test; security-relevant changes need a negative test.
3. Run `npm run check` (tests, generated skills in sync, website in sync) on Node 20, 22 or 24.
4. Preserve defaults: offline, read-only, no API key, zero dependencies, hypotheses unconfirmed, missing data unknown.
5. Skills and the agent catalogue are generated: edit `scripts/build-skills.mjs`, then run `npm run build:skills`. Website HTML is generated: run `npm run build:docs`.
6. Do not add claims you cannot demonstrate. The audit scans documents for unqualified overclaims.

By contributing you agree your work is licensed under Apache-2.0 and you keep your attribution.
