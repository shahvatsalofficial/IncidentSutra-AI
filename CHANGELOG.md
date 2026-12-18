# Changelog

## Unreleased

- Docs home drops the single colored headline word and the off-brand closing band. FAQ rows open on a teal rail. Small screens keep a 48px tap size. OpenSSF Gold is not claimed.
- The shahvatsal.com product page is live at https://shahvatsal.com/open-source/incidentsutra. A request returned HTTP 200 on 2026-12-19. The README and the docs footer link it. OpenSSF Gold is not claimed.
- CodeQL Action is `4.39.7` (`536ab0cf61cdc964bbc218ac93b5274e7c297b2c`). That release addresses GHSA-r4rr-x8p7-qv2x. OpenSSF Gold is not claimed.
- GitHub Pages docs show a cookie consent banner. Accept loads Google Tag Manager (`GTM-5Q3XHSL2`) and Google Analytics 4 (`G-VZMW397WRF`). Decline keeps both off. Footer Cookie settings changes the choice. The CLI stays offline. OpenSSF Gold is not claimed.
- Docs FAQ questions open as one list. The cookie bar sits above the install bar.

## 0.6.8 — 2026-12-17

- `intel ask` answers a CVE or GHSA id from the signed snapshot already in the repository. It prints the snapshot age in days and does not use the network. A weekly workflow downloads public KEV, end-of-life, and OSV data, signs a snapshot, and uploads an artifact. That job does not commit the snapshot. OpenSSF Gold is not claimed.
- Release archives for Windows, macOS, and Linux are Node launchers with SHA-256 checksums. They are not native executables. Homebrew, Scoop, and winget manifests are in `packaging/` and are not published to those catalogs.
- A VS Code extension reads one local report into the Problems panel. It does not use the network. It is not listed on the VS Code Marketplace or Open VSX. The shahvatsal.com page is not live.

## 0.6.7 — 2026-12-17

- A reusable workflow runs triage or analyze offline. A weekly tracking-issue example stays in `examples/` and does not run in this repository. OpenSSF Gold is not claimed.
- `publish-check --format sarif` writes SARIF 2.1.0 with stable fingerprints. The secret value is not in the file. Uploading to Code Scanning is a separate example.
- The repository is a composite action (`uses: shahvatsalofficial/IncidentSutra-AI@v1`). The report upload is off unless `artifact` is true. The shahvatsal.com page is not live.
- A pre-commit hook, plus lefthook and husky snippets, checks staged files offline. A normal run stays under 3 seconds.

## 0.6.6 — 2026-12-17

- A sticky pull request comment writes one plain-language summary and edits that same comment on the next run. The default writes the job summary only and makes no network call. Set `comment` to true to post. A fork or a read-only token falls back to the job summary. Set `enabled` to false to skip the step. The text is size-capped and common secrets are masked. Masking is best effort. OpenSSF Gold is not claimed.

## 0.6.5 — 2026-12-17

- Scorecard v5.7.0 scored `dd1022b` at 7.1, then the job was canceled during an interactive Sigstore device login. The workflow requests `id-token: write`. Run `49853021223` on `a632ce3` scored 7.8. Maintained, Code-Review, CII-Best-Practices, and Contributors stayed at 0. OpenSSF Gold is not claimed. The owner set ClickUp `14yh2xk1v3z` and `14yh2xk1v3a` to merged. The printed score is below 8.
- Packed-install steps and the fast-check property checks run from Node scripts. Workflow files do not call `npm install`. `npm audit signatures` runs in the security workflow. `fast-check` is test-only and is not a dependency of the published package.

## 0.6.4 — 2026-12-16

- One quality, supply-chain and community pass for epic `14yh2xk1v3a`: offline entry, `doctor --offline-proof`, `self-verify`, `migrate-report`, a 26-claim ledger, a four-mutant corpus, `security.txt`, and hand-written types.
- The full `incidentsutra` binary still has opt-in network commands. `incidentsutra-offline` refuses them. Sigstore keyless signing is not in the CLI. OpenSSF Gold is not claimed. Scorecard is not stated as 8 or higher unless the live score says so.
- Hindi `README.hi.md` is a draft and needs review. There is no independent security review of the connectors. A usability study has not been run.

## 0.6.3 — 2026-12-15

- Look and feel for epic `14yh2xk1v39`: brand kit copied from Drive into `docs/brand`, Pages themes Auto / Light / Dark / Mix, `/brand` page, Open Graph card, and a mobile install bar.
- One FAQ source (`docs/faq.json`, 40 questions) renders `09-faq.md`. The README carries the first ten. A non-engineer review has not been run.
- Draft display catalogs for Hindi, Spanish, Portuguese, Japanese, and German. Each page says needs review. Evidence text and UTC timestamps stay unchanged. `--lang`, `--local-time`, and `--interactive` are optional. The default HTML report stays script-free.
- The shahvatsal.com product page is not live. The copy brief is `docs/website-brief.md`. This release does not link a missing page.
- OpenSSF Gold is not claimed.

## 0.6.2 — 2026-12-14

- The documentation site now publishes `favicon.ico`, `apple-touch-icon.png`, `icon-192.png`, and `icon-512-maskable.png`, and every page links the icon, the Apple touch icon, and `site.webmanifest`. Those files are the same bytes as the Drive brand kit in `assets/`.
- The home page shows the horizontal wordmark in light and dark themes. The home page, the user guide, and the README show the same two-event `triage` snapshot as `tests/triage-snapshot.test.mjs`, including the disconfirm line, the export line, and the HTML line. A five-person usability test has not been run.
- Shell completion lists every command, including `blast`, `intel`, `stack`, `secrets`, `publish-check`, `brief`, `watch`, `ask`, and `mcp`. `<command> --help` prints an example for every command. A failed command prints `Next: incidentsutra --help` on stderr.

## 0.6.1 — 2026-12-11

- `benchmark --corpus real` sets `reviewerSignOff` to github.com/vatsalshah-ai on 2026-12-11. The scope is the synthetic corpus labels. The postmortem text is still not copied. This is not a usability study and not a certification.

## 0.6.0 — 2026-12-10

- `connect` can also build CloudWatch, Elasticsearch, OpenSearch, and Grafana query URLs. Those four are simplified GET paths, not the vendor POST APIs. Dry-run stays the default. `--execute` is still mock-tested only. No independent security review is recorded.
- `triage` writes `triage: reading input` and `triage: summary ready` to stderr. Stdout stays the summary or JSON. `<command> --help` prints a short example for `analyze`, `triage`, `connect`, and `benchmark`. The secrets-watch note says SHA-256.
- Docs add the 30-case replay table (`18-real-incidents`). A fresh run scored cause-in-list 21 of 30, false-confidence 0, unknown-honesty 1. `reviewerSignOff` is null. No independent reviewer has signed the corpus.
- Docs add an unused study-consent template and a results page (`19-what-we-learned`) that records sample size 0. The usability study has not been run. There is no top-10 finding list from users.
- New tests: `tests/connectors-kinds.test.mjs` and `tests/triage-snapshot.test.mjs`.

## 0.5.0 — 2026-12-10

- **IncidentSutra Intel (`incidentsutra.intel.v1`):** signed offline knowledge packs (`intel build|sign|verify|import|status|update`) with detached Ed25519 signatures, rollback protection, staleness gates, and fail-closed licence/provenance manifests (`THIRD_PARTY_NOTICES.md` per pack). Intel output is always labelled external and dated, never mixed with Observed evidence.
- **Stack fingerprinting (`stack`):** 66 deterministic rules with false-positive guards, version-range advisory matching (`R-ADV-001`, always labelled `possible`), and CISA KEV links.
- **Cloud and provider correlation:** AWS/Azure/GCP audit-log indicators, Kubernetes pod failure reasons, multi-region and multi-cloud warnings, and provider incident overlap (`R-PRV-001`, separated as "observed" vs "provider said").
- **Exposed-key detection (`secrets scan|watch`, `publish-check`):** 58 provider detectors (22 core + 36 extended), GitHub/npm CRC32-base62 checksum validation, entropy and example filtering, git-log patch scanning, provider runbooks, `publish-check` exit code 2 on real keys, and opt-in k-anonymity leak watch. Secrets are never printed. `--verify-live` is not implemented.
- **Security-incident mode (`analyze --security`):** 30 data-driven rules in `rules/security/*.json` mapped to MITRE ATT&CK ids, "Could this be a security incident?" fork with preserve-evidence guidance (`R-SEC-001`, indicator only — never "breach confirmed").
- **End-of-life and version drift:** UTC calendar-day EOL math across time zones, upgrade targets, and factual wording ("no longer receives fixes", never claiming a vulnerability).
- **Assistants and read-only MCP (`brief`, `watch`, `ask`, `mcp`):** newline-delimited JSON-RPC 2.0 stdio MCP server (`2024-11-05`) with 6 read-only tools, 16,000-char output caps, and untrusted-data markers.
- **Brand kit and GitHub Actions:** synced Drive brand icons (`favicon.ico`, `apple-touch-icon.png`, `icon-192.png`, `icon-512-maskable.png`, `social-card.png`), added composite `publish-check` GitHub Action and scheduled `intel-pack.yml` workflow.

## 0.4.1 — 2026-12-10 — connector hardening

- `connect --execute` now connects only to the address that passed the SSRF check. A second DNS answer cannot swap it (DNS rebinding).
- Blocks IPv4-mapped IPv6 (`::ffff:127.0.0.1`), carrier-grade NAT (100.64.0.0/10), benchmark and reserved ranges, multicast, and `::`.
- The time limit is now a total deadline, not only an idle timeout.
- Found by an author self-review. This is not an independent security review.

## 0.4.0 — 2026-12-10

- `collect` prints 12 copy-paste stack templates and a readiness checklist. The score is a fraction of checks met. It is not a probability.
- `check record` appends a hash-chained disconfirmation ledger. `analyze --ledger` lists checks that came back `contradicts`. Nothing is auto-confirmed.
- `benchmark --corpus real` replays 30 synthetic reconstructions of public incidents and reports cause-in-top-k, false-confidence, and unknown-honesty. `reviewerSignOff` is null. No independent reviewer has signed the corpus.
- Redaction accepts `.incidentsutra/redaction.json`: extra patterns, field allow and deny, a service keep-list, and HMAC pseudonyms (`user_` plus 8 hex chars). `redact --share-safe` writes a vendor-safe copy and a coverage count. This is not a guarantee that every secret is found.
- `sign` also writes an in-toto-style statement. The release workflow checks a CycloneDX SBOM with an empty component list, because the package has no runtime dependencies. Sigstore keyless signing is not implemented. `verify --identity` fails closed and says so.
- `connect` can build Prometheus, Loki, and Sentry queries. Dry-run is the default. `--execute` is opt-in, refuses private and metadata addresses, does not follow redirects, and reads the token from the environment. `policies/default.json` still has `"network": false`. `doctor` still lists live connectors under `notImplemented` for the default offline path.
- `blast` groups alerts, names a first-affected service, and computes a burn rate only when an SLO target is in the events.
- `export` writes GitHub, Jira, Confluence, Notion, and plain drafts. Owner and due stay `TODO`.
- `doctor --bench` times a 2,000-line sample and states the ceiling: the report keeps at most `--max-events`. It does not load 1,000,000 events into the report.
- `skills doctor`, `skills update`, and `skills uninstall` refuse to overwrite a file you edited. Native IDE activation is still not tested.
- `triage` prints a short plain summary. `--no-color` and `NO_COLOR` are accepted. Unknown commands suggest a near match. `completion` prints bash, zsh, fish, and PowerShell scripts. No usability study with unfamiliar people has been run.
- Hypotheses carry stable rule ids (`R-CHG-001` and the rest in `packages/core/rules/CHANGELOG.md`). `explain` prints the rule, the matched evidence, and what would make the hypothesis go away.
- Clock skew stays `unassessed` unless a parent/child span or a cross-host request/response pair is present. Then the report says `estimated bounds`. That is not a clock correction.
- `serve` accepts `--token-file` and `--print-token`, rate-limits, pages `/v1/events`, sends an ETag, and serves `/openapi.json`. The access log has no payloads.
- A study protocol is in the docs. Results are n=0. The study has not been conducted.

## 0.3.0 — 2026-12-08 — trust and correctness

- Redaction now masks env-style names (`AWS_SECRET_ACCESS_KEY=`), quoted and JSON values, URL userinfo when the password contains `@`, connection-string passwords, and the provider patterns in `packages/core/rules/secrets.json`. A high-entropy token next to a secret keyword is masked. IPv6 and MAC addresses are masked unless `--keep-network-ids`.
- Card masking uses issuer ranges and Luhn, and it no longer eats the space after a long order id.
- Hidden Unicode and ANSI controls are replaced with visible `<U+XXXX>` or `<ESC>` markers and counted.
- Oversized input and the event cap no longer abort the run. The report keeps the first records, sets `partial`, and records a `truncated_input` gap. `--max-events` and `--max-bytes` raise the caps. Identical records are dropped inside a file and across files.
- Timestamps stay strict RFC3339 unless you opt in: `--allow-space-time`, `--time-format epoch-s|epoch-ms|epoch-ns|apache|syslog`, `--assume-offset`, `--assume-year`. Assumptions are listed under unknowns.
- OTLP metrics and spans, gzip, delimiter-sniffed CSV, nginx combined lines, and Docker JSON log lines are accepted. An unknown JSON shape names the keys it saw.
- `verify` reports `intact-but-unsigned` when the digest matches. `--require-signature` fails closed. `sign` writes a detached Ed25519 signature. This is not Sigstore.
- New output directories are mode `0700` and new files `0600` on POSIX. A non-empty `--out` is refused unless `--force`. Symlinked output paths are refused. On Windows the tool does not rewrite ACLs.
- HTML and Markdown reports show an UNSIGNED badge. The digest is still not a signature.
- README and the documentation site use the IncidentSutra mark from the brand kit: horizontal lockup (light and dark), mark, favicon, and the Open Graph card. Page colours follow incident blue (`#0A5A88`) and pulse cyan (`#0E8DB8`).

## 0.2.4 — 2026-12-03 — security and quality automation

- Fixed scanner findings: telemetry files are size-checked and read through one handle (no check-then-read race), diagram labels escape quotes, two unused variables removed, the actionlint image is pinned by digest.
- Security and quality automation: CodeQL, secret scan (gitleaks), dependency review, zero-dependency rule, workflow lint (actionlint, zizmor), OpenSSF Scorecard, coverage gate, packed-package install test, nightly run, Dependabot for actions. All actions pinned to full commits, checkout keeps no token, every job has a time limit.
- Logo `assets/logo.svg` on the README and the documentation site.
- Contributor skill `.agents/skills/repo-hygiene`: delete scratch files before the session ends. Claude Code, Cursor, Antigravity, and Kiro follow it. It is not one of the 20 product skills.

## 0.2.3 — 2026-12-01 — shared agent context and release process

- One `AGENTS.md` shared by Claude Code, Cursor and Antigravity; `CLAUDE.md` and `GEMINI.md` import it.
- New `docs/RELEASE.md`, `docs/HANDOFF.md` and `npm run release:prepare`.
- `skills install --host antigravity` copies skills to `.agents/skills`.
- Local knowledge base lives in the parent folder `../steering/`. It is gitignored, not committed, and not a ClickUp document.

## 0.2.2 — 2026-11-26 — documentation website, light-theme reports

- Documentation rebuilt as a website: light theme by default with a dark toggle, sidebar, search, mobile menu, diagrams, flowcharts, charts, visual guide, glossary and six runnable real-world scenarios.
- HTML incident and audit reports now open in light theme, with a script-free dark toggle.

## 0.2.1 — 2026-11-16 — maintenance

- CI and release workflows moved to the latest GitHub Action majors (checkout v7, setup-node v7, upload-artifact v7).
- Version metadata (package, plugin manifest, citation, status docs) aligned at 0.2.1; first npm release was 0.2.0.
- Evidence (tests, audit, benchmark, samples) regenerated for this version.

## 0.2.0 — 2026-11-11 — audit reports, hardening, public release

**Added**
- `audit` command: 20 automated checks, written as `audit-report.html`, `.md` and `.json`.
- `benchmark` command: 26 synthetic incident case families with self-authored expectations.
- `redact` preview, `verify --input` source re-hash, `--version`, `--synthetic` banner.
- Reports now come as HTML, Markdown and JSON (`incident-report.*`), plus a separate `postmortem-draft.md` (blameless template with human TODOs), `hypothesis-register.md`, `provenance.json`.
- Hypothesis families: change, dependency, saturation, datastore, latent defect, alternative, unknown; each with must-be-true, contradictions, disconfirming observations and unexecuted read-only diagnostics.
- Event schema v2: `timestampNs`, `timePrecision`, `originalTimestamp`, `originalOffset`, `observedTimestamp`, `timeBasis`, `dimensions`, `ingestionWarnings`, `sensitivityClass`.
- Report schema v2, agent output schema, observed/inferred/unknown/not-run `claims`, reusable `contract`.
- 20 role-specific skills generated from one table (`scripts/build-skills.mjs`), necessity catalogue, compatibility matrix.
- Documentation set in `documents/IncidentSutra-AI` (Markdown + HTML), evidence, `llms.txt`, `CITATION.cff`, `NOTICE`, `SUPPORT.md`.

**Fixed**
- CI failed on Windows with Node 20 (`node --test tests/*.test.mjs` is not glob-expanded); now `node --test`.
- Symlink tests failed with `EPERM` on hosts that forbid symlinks; they now return early there.
- Timestamps: calendar-invalid dates, hour 24, second 60 and oversized offsets are rejected explicitly; nanosecond precision kept as an integer string; OTLP `timeUnixNano` of `0` treated as unset; JSON numbers beyond 2^53 rejected.
- Equal timestamps now sort by sub-millisecond value, then source file, then record (stable, deterministic).
- Unparseable files no longer abort the whole run; they are reported as ingestion errors.
- Redaction extended: JWT, private keys, URL credentials, token prefixes, IPv4, Luhn cards, SSN, phone; `Authorization: Bearer x` no longer leaves a dangling scheme.
- Server: forged `Host` headers rejected (DNS-rebinding), request timeouts, extra read-only routes.
- Skills were one template with one swapped sentence; now role-specific.

**Packaging**: `private` removed, `files`, `exports`, provenance-enabled `publishConfig`, zero dependencies.

## 0.1.0 — initial local starter

Local CLI with read-only event ingestion, source hashes, timeline and competing hypothesis reports, verification, report comparison, Agent Skills, localhost server, fixtures and automated tests.
