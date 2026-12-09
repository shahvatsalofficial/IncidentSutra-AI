# Handoff

Shared working memory for all tools. Keep it short and current. Newest entry first in the log. Dates are the commit author's local dates.

## Current state

- This branch is `release/0.4.0` (unique features for Open Contribution epic `14yh2xk1v38`). npm publish happens when tag `v0.4.0` is pushed after the release pull request merges.
- Previous published release: `incidentsutra@0.3.0` (tag `v0.3.0`, commit `c2b65c7`).
- Website: https://shahvatsalofficial.github.io/IncidentSutra-AI/ deployed from `main` by `pages.yml`.
- Honest human gates still open after this release: usability study n=0 (`14yh2xk1v51`), independent reviewer sign-off on the real corpus, native IDE activation, independent security review of `packages/connectors`. Do not mark those ClickUp tasks merged.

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

- 2026-12-10: `release/0.4.0` prepared. Fifteen unique-feature tasks in one release. Study protocol shipped with n=0. Cursor.
- 2026-12-08: 0.3.0 released. PR 5 `c2b65c7`. npm 0.3.0. ClickUp `14yh2xk1v36` and 11 subtasks merged.
