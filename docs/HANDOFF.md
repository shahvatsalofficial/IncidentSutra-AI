# Handoff

Shared working memory for all tools. Keep it short and current. Newest entry first in the log. Dates are the commit author's local dates.

## Current state

- Published: `incidentsutra@0.5.0` (tag `v0.5.0`, commit `ec4c0e6`, pull request 10). `0.6.0` is prepared in this tree and is not tagged until checks pass.
- Website: https://shahvatsalofficial.github.io/IncidentSutra-AI/ deployed from `main` by `pages.yml`.
- ClickUp epic `14yh2xk1v38`: 11 subtasks merged with comments. Still open until a human gate is actually met: `14yh2xk1v43` (no independent reviewer), `14yh2xk1v46` (security review noted as not done; query builders added in 0.6.0), `14yh2xk1v4w` (no 5-person UX test), `14yh2xk1v51` (study n=0).

## Open

| Item | Who | Note |
|---|---|---|
| Revoke the GitHub token that was pasted into a chat | owner | it was not stored in this repository |
| Test native skill discovery in Claude Code, Cursor, Antigravity | anyone | record evidence in `compatibility-matrix.json` |
| Usability study (5 on-call + 3 security) | owner | protocol in `documents/IncidentSutra-AI/16-study-protocol.md`; results n=0 |
| Independent reviewer for `benchmark --corpus real` | external | `reviewerSignOff` stays null |
| Independent security review of connectors | external | T12 residual risk |

## Not verified

- Native skill activation in each IDE
- Sigstore keyless signing (documented as external; not in the tool)
- Production endpoints for `connect --execute` (mock only)
- OpenSSF Gold (Scorecard publishes results; Gold is not claimed)

## Log

- 2026-12-10: `0.6.0` prepared. 349/349 tests. Query-URL builders for CloudWatch, Elasticsearch, OpenSearch, and Grafana (simplified GET, not vendor POST). Replay page and study pages added. Reviewer sign-off and the usability study stay open. Cursor.
- 2026-12-10: `release/0.4.0` prepared. Fifteen unique-feature tasks in one release. Study protocol shipped with n=0. Cursor.
- 2026-12-08: 0.3.0 released. PR 5 `c2b65c7`. npm 0.3.0. ClickUp `14yh2xk1v36` and 11 subtasks merged.
