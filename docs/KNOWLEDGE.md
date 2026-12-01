# Knowledge base

Working memory for IncidentSutra AI. `docs/STATUS.md` is the source of truth for what the product does. This file is the session map: where the work stopped, what is open, and where ClickUp holds the same record.

Update this file in the same change as any behavior, documentation, release, or status edit. Then update the ClickUp task named below. The procedure is in `AGENTS.md`.

## Identity

- Product: IncidentSutra AI. Offline, read-only incident evidence CLI. Not a production incident controller and not an automatic root-cause engine.
- Creator: Vatsal Shah. Official site: https://shahvatsal.com
- Repo: https://github.com/shahvatsalofficial/IncidentSutra-AI
- npm: `incidentsutra`. Latest release: `0.2.2` (signed provenance). GitHub release `v0.2.2`.
- Site: https://shahvatsalofficial.github.io/IncidentSutra-AI/
- License: Apache-2.0. Node.js 20+. Zero runtime dependencies.

## Where Claude stopped (2026-12-01)

`main` is clean at `db79692` (`docs: update handoff after green CI`). The commit before that, `018fcf2`, added the shared agent context. CI including macOS had passed on `018fcf2`. Nothing was left uncommitted.

Shipped in that work, still under `## Unreleased` in `CHANGELOG.md` (not a new npm version):

- One `AGENTS.md` for Claude Code, Cursor, and Google Antigravity. `CLAUDE.md` and `GEMINI.md` only point at it.
- `docs/HANDOFF.md`, `docs/RELEASE.md`, `npm run release:prepare`.
- `skills install --host antigravity` copies skills to `.agents/skills`.

## What works

Taken from `docs/STATUS.md` for v0.2.2. Do not add claims that file does not make.

Offline JSON, JSONL, CSV, and OTLP log ingestion. Strict RFC3339 with nanosecond retention. Deterministic evidence IDs and SHA-256 source hashes. Duplicate, symlink, and size handling. Best-effort redaction with counts. Rule-based competing hypotheses that stay `unconfirmed`, with contradictions and unexecuted read-only diagnostics. Markdown, HTML, and JSON reports. Blameless postmortem draft. Report verification, source re-hash, and comparison. Automated self-audit. 26-case synthetic benchmark. Loopback bearer-token GET-only API. 20 generated role-specific skills and a project-local installer.

## Not true yet

Live observability connectors, LLM inference, calibrated confidence, multi-tenant server, tested native skill activation in Claude Code, Cursor, or Antigravity, real production telemetry, an independent third-party audit, a real-phone check of the website.

## Open

| Item | Who |
|---|---|
| Revoke the GitHub token that was pasted into a chat. It was not stored in this repository. | owner |
| Release the unreleased agent-context changes. Follow `docs/RELEASE.md`. | owner decides |
| Test native skill discovery in Claude Code, Cursor, and Antigravity. Record evidence in `compatibility-matrix.json`. | anyone |

## ClickUp

Workspace `90161583287`, Team Space `90166841558`.

- List: IncidentSutra AI, id `1300210000009461`.
- Task: [IncidentSutra AI knowledge base](https://app.clickup.com/90161583287/t/14yh2xk1wa1), id `14yh2xk1wa1`.

The ClickUp Docs API returned `403 Access denied` for this token, so there is no Doc yet. The task description holds this record. A browser session was not logged in at `app.clickup.com`, so a Doc was not created there.

## Log

- 2026-12-01: Cursor continued after Claude. Added this file, the ClickUp update rule, the Team Space list, and the knowledge-base task. MCP was at the daily limit (100/100). The API key created the list and the task. Docs API and the browser login were not available.
- 2026-12-01: Claude added shared `AGENTS.md`, handoff, release runbook, `release:prepare`, and the Antigravity skill host. CI including macOS passed on `018fcf2`.
