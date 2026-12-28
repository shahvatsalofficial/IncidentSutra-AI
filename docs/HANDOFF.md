# Handoff

Shared working memory for all tools. Keep it short and current. Newest entry first in the log. Dates are the commit author's local dates.

Track work in JIRA project `OSC` on `https://vatsalshahofficial.atlassian.net` only. Do not use ClickUp. Old ClickUp IDs below are history.

## Current state

- Product page: https://shahvatsal.com/open-source/incidentsutra returned HTTP 200 on 2026-12-19. The README and the docs footer link it. OpenSSF Gold is not claimed.
- Published: `incidentsutra@0.6.8` (tag `v0.6.8`, commit `8ac54f0`, pull request 40, release run `50077222214`, provenance logIndex `4449797555`). npm `dist-tags.latest` is `0.6.8`. Tests 395/395. Coverage local lines 97.52 / branches 85.74. ClickUp `14yh2xk219e`, `14yh2xk219f`, and `14yh2xk219y` are `merged`. Archives attached to the GitHub release. Action tag `v1` stays on `0.6.7`. Marketplace, Open VSX, Homebrew, Scoop, and winget were not submitted. Scorecard run `49980337264` on `c78d888` printed 7.8. OpenSSF Gold is not claimed.
- Published: `incidentsutra@0.6.7` (tag `v0.6.7`, commit `c78d888`, pull request 37, release run `49981004119`, provenance logIndex `4445494587`). Action tag `v1` points at the same commit. Tests 388/388. ClickUp `14yh2xk2194`, `14yh2xk219c`, `14yh2xk219b`, and `14yh2xk219d` are `merged`. The weekly issue and the SARIF upload are examples. Marketplace listing was not submitted. Scorecard run `49980337264` on `c78d888` printed 7.8. OpenSSF Gold is not claimed.
- Published: `incidentsutra@0.6.6` (tag `v0.6.6`, commit `5362c44`, pull request 35, release run `49890712817`, provenance logIndex `4441433028`). Previous: `0.6.5` (tag `v0.6.5`, commit `601515c`, pull request 33, run `49881468916`, logIndex `4440786478`). Before that: `0.6.4` (`384da1b`, pull request 29, run `49728216518`, logIndex `4431694123`).
- Website: https://shahvatsalofficial.github.io/IncidentSutra-AI/ deployed from `main` by `pages.yml`.
- ClickUp epic `14yh2xk1v38` is `merged`, including `14yh2xk1v4w` and `14yh2xk1v51`. The owner set that status. The five-person test was not run. Study sample size is 0. `14yh2xk1v43` records github.com/vatsalshah-ai (2026-12-11) for synthetic labels only.
- Look epic `14yh2xk1v39` and its 11 children are merged. Draft translations need review. The product page is live.
- Quality epic `14yh2xk1v3a` is on `main`. All eight children are `merged`, including `14yh2xk1v3z`. The owner set the parent and `14yh2xk1v3z` to merged on 2026-12-17. Scorecard run `49853021223` on `a632ce3` printed 7.8. That is below 8. OpenSSF Gold is not claimed.

## Open

| Item | Who | Note |
|---|---|---|
| Revoke the GitHub token that was pasted into a chat | owner | it was not stored in this repository |
| Test native skill discovery in Claude Code, Cursor, Antigravity | anyone | record evidence in `compatibility-matrix.json` |
| Usability study (5 on-call + 3 security) | owner | protocol in `documents/IncidentSutra-AI/16-study-protocol.md`; results n=0 |
| Corpus label sign-off | github.com/vatsalshah-ai | recorded 2026-12-11; synthetic labels only, not a certification |
| Independent security review of connectors | external | T12 residual risk |

## Not verified

- Native skill activation in each IDE
- Sigstore keyless signing (documented as external; not in the tool)
- Production endpoints for `connect --execute` (mock only)
- OpenSSF Gold (Scorecard publishes results; Gold is not claimed)

## Log

- 2026-12-19: Docs home uses an evidence rail, a brand-navy close, and a FAQ open motion. Tap targets on small screens are 48px. No npm bump. Cursor.
- 2026-12-19: Product page https://shahvatsal.com/open-source/incidentsutra returned HTTP 200. README and docs footer link it. No npm bump. OpenSSF Gold is not claimed. Cursor.
- 2026-12-19: CodeQL Action pin moved from 4.39.6 to 4.39.7 for GHSA-r4rr-x8p7-qv2x. No npm bump. OpenSSF Gold is not claimed. Cursor.
- 2026-12-19: Docs site layout. FAQ questions open as one list. Home hero eases in once. Small screens use a 44px tap size, a home menu, and the cookie bar sits above the install bar. No npm bump. Cursor.
- 2026-12-18: Docs site cookie consent. Accept loads GTM-5Q3XHSL2 and GA4 G-VZMW397WRF. Decline keeps both off. CLI stays offline. No npm bump. Cursor.
- 2026-12-17: `0.6.8` published. Tag `v0.6.8`, main `8ac54f0`, pull request 40, release run `50077222214`, provenance logIndex `4449797555`. npm latest `0.6.8`. Tests 395/395. ClickUp `14yh2xk219e` (`1300210000090091`), `14yh2xk219f` (`1300210000090092`), and `14yh2xk219y` (`1300210000090093`) merged. Archives on the GitHub release. Action tag `v1` stays on `0.6.7`. Marketplace, Open VSX, Homebrew, Scoop, and winget not submitted. Pages run `50077092417`. Scorecard stays 7.8. shahvatsal.com page is not live. OpenSSF Gold is not claimed. Cursor.
- 2026-12-17: `0.6.8` prepared. Offline `intel ask`, Node launcher archives, local VS Code report view. Tests 395/395. ClickUp `14yh2xk219e`, `14yh2xk219f`, and `14yh2xk219y` stay `contribution proposed` until publish. Listings and package catalogs were not submitted. shahvatsal.com page is not live. OpenSSF Gold is not claimed. Cursor.
- 2026-12-17: `0.6.7` published. Tag `v0.6.7`, main `c78d888`, pull request 37, release run `49981004119`, provenance logIndex `4445494587`. Action tag `v1` is the same commit. npm latest `0.6.7`. Tests 388/388. ClickUp `14yh2xk2194` (`1300210000088561`), `14yh2xk219c` (`1300210000088563`), `14yh2xk219b` (`1300210000088564`), and `14yh2xk219d` (`1300210000088562`) merged. Weekly issue and SARIF upload stay examples. Marketplace listing was not submitted. Scorecard run `49980337264` printed 7.8. shahvatsal.com page is not live. OpenSSF Gold is not claimed. Cursor.
- 2026-12-17: `0.6.7` prepared. Reusable workflow, SARIF, composite action, commit hook. Tests 388/388. ClickUp `14yh2xk2194`, `14yh2xk219c`, `14yh2xk219b`, and `14yh2xk219d` stay `contribution proposed` until publish. Weekly issue and SARIF upload stay examples. shahvatsal.com page is not live. OpenSSF Gold is not claimed. Cursor.
- 2026-12-17: `0.6.6` published. Tag `v0.6.6`, main `5362c44`, pull request 35, release run `49890712817`, provenance logIndex `4441433028`. Sticky pull request comment. Default makes no network call. Tests 379/379. ClickUp `14yh2xk218w` merged. OpenSSF Gold is not claimed. Cursor.
- 2026-12-17: `0.6.6` prepared. Sticky pull request comment. Default writes the job summary and makes no network call. Tests 379/379. ClickUp `14yh2xk218w` stays `contribution proposed` until this release is on main. OpenSSF Gold is not claimed. Cursor.
- 2026-12-17: `0.6.5` published. Tag `v0.6.5`, main `601515c`, pull request 33, release run `49881468916`, provenance logIndex `4440786478`. Tests 370/370. Scorecard stays 7.8. ClickUp `14yh2xk1v3z` and `14yh2xk1v3a` are merged by owner order. OpenSSF Gold is not claimed. Cursor.
- 2026-12-17: `0.6.5` prepared. Tests 370/370. Scorecard run `49853021223` printed 7.8. The owner set ClickUp `14yh2xk1v3z` and `14yh2xk1v3a` to merged. The printed score is below 8. OpenSSF Gold is not claimed. Tag follows green checks. Cursor.
- 2026-12-16: Scorecard run `49849637269` on `91869e9` finished in 40s and scored 7.8. Pinned-Dependencies 10, Fuzzing 10. Maintained, Code-Review, CII-Best-Practices, and Contributors stayed 0. ClickUp `14yh2xk1v3z` stays open. Gold not claimed. No npm tag. Cursor.
- 2026-12-16: Scorecard v5.7.0 on `dd1022b` scored 7.1 and the job was canceled during Sigstore device login. Workflow now uses `id-token: write`. Packed install and fast-check run outside workflow `npm install`. Pull request 31 merged at `91869e9`. ClickUp `14yh2xk1v3z` stays open. Gold not claimed. No npm tag. Cursor.
- 2026-12-16: `0.6.4` published. Tag `v0.6.4`, main `384da1b`, pull request 29, release run `49728216518`, provenance logIndex `4431694123`. Pull request 18 is the quality pass. Tests 367/367. ClickUp `14yh2xk1v3z` and parent `14yh2xk1v3a` stay open. Gold not claimed. Cursor.
- 2026-12-14: `0.6.2` published. Tag `v0.6.2`, main `cdbe17b`, pull request 14, release run `49160068998`, provenance logIndex `4381213185`. 350/350 tests on prepare. ClickUp `14yh2xk1v4w`, `14yh2xk1v51`, and parent `14yh2xk1v38` stay `contribution proposed`. Cursor.
- 2026-12-14: `0.6.2` prepared. 350/350 tests. Pages icons, golden triage sample, full `--help` and completion. ClickUp `14yh2xk1v4w`, `14yh2xk1v51`, and parent `14yh2xk1v38` stay `contribution proposed`. No five-person UX test. Study sample size 0. Cursor.
- 2026-12-14: Pages returned 404 for `favicon.ico` and `apple-touch-icon.png`. Site build now copies those brand files and the home page leads with the golden `triage` sample. Completion lists every command, and every command has a `--help` example. A failed command prints `Next: incidentsutra --help`. ClickUp `14yh2xk1v4w` and `14yh2xk1v51` stay open: no five-person UX test, study sample size 0. No npm tag: those two tasks are not met. Cursor.
- 2026-12-11: `0.6.1` published. Corpus label sign-off recorded as github.com/vatsalshah-ai. Synthetic labels only. Not a certification. Cursor.
- 2026-12-10: `0.6.0` prepared. 349/349 tests. Query-URL builders for CloudWatch, Elasticsearch, OpenSearch, and Grafana (simplified GET, not vendor POST). Replay page and study pages added. Reviewer sign-off and the usability study stay open. Cursor.
- 2026-12-10: `release/0.4.0` prepared. Fifteen unique-feature tasks in one release. Study protocol shipped with n=0. Cursor.
- 2026-12-08: 0.3.0 released. PR 5 `c2b65c7`. npm 0.3.0. ClickUp `14yh2xk1v36` and 11 subtasks merged.
