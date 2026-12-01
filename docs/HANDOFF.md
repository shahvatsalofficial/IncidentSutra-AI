# Handoff

Shared working memory for all tools. Keep it short and current. Newest entry first in the log. Dates are the commit author's local dates.

## Current state

- Latest release: `incidentsutra@0.2.2` on npm (signed provenance) and GitHub release `v0.2.2`.
- Website: https://shahvatsalofficial.github.io/IncidentSutra-AI/ deployed from `main` by `pages.yml`.
- Unreleased on `main`: see `## Unreleased` in `CHANGELOG.md`.

## Open

| Item | Who | Note |
|---|---|---|
| Revoke the GitHub token that was pasted into a chat | owner | it was not stored in this repository |
| Release the unreleased changes | owner decides | follow docs/RELEASE.md; CI including macOS passed on 018fcf2 |
| Test native skill discovery in Claude Code, Cursor, Antigravity | anyone | record evidence in `compatibility-matrix.json` |
| Live connectors, calibrated scoring, team server | not started | see `ROADMAP.md` |

## Not verified

Real production telemetry, native skill activation in any tool, redaction false-negative rate on real data, independent third-party audit, real-phone visual check of the website.

## Log

- 2026-12-01: Cursor added `docs/KNOWLEDGE.md` and the ClickUp update rule in `AGENTS.md`. ClickUp list `1300210000009461`, task `14yh2xk1wa1`. MCP daily limit was already spent. Docs API returned 403. The browser was not logged in.
- 2026-12-01: one shared `AGENTS.md`, this file, `docs/RELEASE.md`, `release:prepare` script, `antigravity` skill host.
- 2026-11-26: released 0.2.2 (documentation website, light-theme reports).
- 2026-11-16: released 0.2.1. 2026-11-15: first public release 0.2.0.
