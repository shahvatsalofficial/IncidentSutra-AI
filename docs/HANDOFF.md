# Handoff

Shared working memory for all tools. Keep it short and current. Newest entry first in the log. Dates are the commit author's local dates.

## Current state

- This commit is `0.3.0` (trust and correctness, one release for the eleven Open Contribution fixes, plus the Drive brand mark on the README and the site). npm publish happens when tag `v0.3.0` is pushed after the release pull request merges.
- Previous published release until that tag workflow finishes: `incidentsutra@0.2.4`.
- Website: https://shahvatsalofficial.github.io/IncidentSutra-AI/ deployed from `main` by `pages.yml`.
- Local `npm test` during `release:prepare`: 297 pass, 0 fail. Audit on Windows: `PASS_WITH_NOTES` (19 pass, 1 skipped: symlink creation is forbidden on this host).

## Open

| Item | Who | Note |
|---|---|---|
| Revoke the GitHub token that was pasted into a chat | owner | it was not stored in this repository |
| Test native skill discovery in Claude Code, Cursor, Antigravity | anyone | record evidence in `compatibility-matrix.json` |
| Live connectors, calibrated scoring, team server | not started | see `ROADMAP.md` |

## Not verified

Real production telemetry, native skill activation in any tool, redaction false-negative rate on real data, independent third-party audit, real-phone visual check of the website.

## Log

- 2026-12-08: prepared 0.3.0. One version for env-style secrets, URL userinfo, quoted values, card false positives, token catalog, partial reads, unsigned-vs-signed verify, opt-in time formats, OTLP metrics and spans, hidden characters, and private output modes. README and Pages use the Google Drive brand mark. OpenSSF Gold is not claimed. Sigstore keyless signing is not implemented.
- 2026-12-03: released 0.2.4 through a release pull request (scanner fixes, security and quality automation, logo, repo-hygiene).
- 2026-12-03: pull request 2 (scanner findings) merged. `main` protected: pull request and 16 checks required, admins included, no force push or deletion; macOS is not required. Open scanner items are OpenSSF Scorecard only. Not released to npm.
- 2026-12-03: repository settings enabled: secret scanning, push protection, Dependabot alerts and security updates, private vulnerability reporting. Pull request 1 passed all 18 checks and was merged into main with the owner approval. Not released to npm.
- 2026-12-03: branch `ci/security-quality`: security and quality workflows, pinned actions. Local coverage measured 98.9% lines, 88.4% branches, 96.5% functions.
- 2026-12-01: logo on the README and the site. Repo-hygiene skill and rules for Claude Code, Cursor, Antigravity, and Kiro. Scratch files are deleted before a session ends.
- 2026-12-01: released 0.2.3 (shared agent context, release script, antigravity host).
- 2026-12-01: Knowledge base is the parent folder `../steering/`. It is gitignored and is not stored in ClickUp. `docs/KNOWLEDGE.md` was removed (owner approved the commit in release 0.2.3).
- 2026-12-01: one shared `AGENTS.md`, this file, `docs/RELEASE.md`, `release:prepare` script, `antigravity` skill host.
- 2026-11-26: released 0.2.2 (documentation website, light-theme reports).
- 2026-11-16: released 0.2.1. 2026-11-15: first public release 0.2.0.
