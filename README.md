<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/logo-horizontal-dark.svg">
    <img src="assets/logo-horizontal-light.svg" width="360" alt="IncidentSutra AI">
  </picture>
</p>

<h1 align="center">IncidentSutra AI</h1>

<p align="center"><strong>Observe precisely. Reason cautiously. Recover responsibly.</strong></p>

**Offline, read-only incident investigation CLI** that turns exported logs, metrics, alerts and deployment records into an **auditable UTC timeline**, **competing root-cause hypotheses with counter-evidence**, and a **blameless postmortem draft**, as **Markdown, HTML and JSON**. It also ships **20 portable Agent Skills** for Claude Code, Cursor, Codex, Gemini CLI and GitHub Copilot.

## Start here

- **I am on call.** Run `triage` on the files you exported. Read the timeline before the room picks one story.
- **I am a security person.** The key scan flags token shapes on your machine. It does not call the vendor, and a match is not a breach verdict.
- **I use an AI assistant.** Skill files copy into the project. Whether Cursor, Claude, Codex, Gemini, or Copilot loads them by itself is not tested.
- **I am a manager.** The report separates observed facts, open causes, unknown gaps, and checks that were not run. It does not name a culprit.

The block below is the same two-event sample the tests lock. It is text in the repo, not an external player.

<p align="center">
  <a href="https://github.com/shahvatsalofficial/IncidentSutra-AI/actions/workflows/ci.yml"><img src="https://github.com/shahvatsalofficial/IncidentSutra-AI/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="https://github.com/shahvatsalofficial/IncidentSutra-AI/actions/workflows/codeql.yml"><img src="https://github.com/shahvatsalofficial/IncidentSutra-AI/actions/workflows/codeql.yml/badge.svg" alt="CodeQL"></a>
  <a href="https://github.com/shahvatsalofficial/IncidentSutra-AI/actions/workflows/scorecard.yml"><img src="https://github.com/shahvatsalofficial/IncidentSutra-AI/actions/workflows/scorecard.yml/badge.svg" alt="OpenSSF Scorecard workflow"></a>
  <a href="https://www.npmjs.com/package/incidentsutra"><img src="https://img.shields.io/badge/npm-provenance-blue" alt="npm provenance at publish"></a>
  <a href="https://github.com/shahvatsalofficial/IncidentSutra-AI/actions/workflows/security.yml"><img src="https://github.com/shahvatsalofficial/IncidentSutra-AI/actions/workflows/security.yml/badge.svg" alt="Security"></a>
  <a href="https://github.com/shahvatsalofficial/IncidentSutra-AI/actions/workflows/quality.yml"><img src="https://github.com/shahvatsalofficial/IncidentSutra-AI/actions/workflows/quality.yml/badge.svg" alt="Quality"></a>
  <a href="https://www.npmjs.com/package/incidentsutra"><img src="https://img.shields.io/npm/v/incidentsutra.svg" alt="npm"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-Apache--2.0-blue.svg" alt="License: Apache-2.0"></a>
  <img src="https://img.shields.io/badge/dependencies-0-brightgreen.svg" alt="Dependencies: 0">
  <img src="https://img.shields.io/badge/node-%3E%3D20-339933.svg" alt="Node >=20">
</p>

<p align="center"><strong>Website:</strong> <a href="https://shahvatsalofficial.github.io/IncidentSutra-AI/">shahvatsalofficial.github.io/IncidentSutra-AI</a> · <strong>Product page:</strong> <a href="https://shahvatsal.com/open-source/incidentsutra">shahvatsal.com/open-source/incidentsutra</a> · Created and maintained by <strong>Vatsal Shah</strong> (<a href="https://github.com/shahvatsalofficial">@shahvatsalofficial</a>). No API key and no telemetry on the default path. `connect --execute` is opt-in. No runtime dependencies.</p>

---

## Install

One command on each system. Node 20 or newer is required. The release archives are launchers, not native executables.

```bash
npm install -g incidentsutra
```

Windows, macOS, and Linux all use that npm command. The GitHub release also has `incidentsutra-windows-x64.zip`, `incidentsutra-macos-x64.zip`, and `incidentsutra-linux-x64.zip` plus `SHA256SUMS`. Homebrew, Scoop, and winget manifests are in `packaging/`. They are not published to those catalogs.

## Try it in 30 seconds

```bash
npx incidentsutra triage --input fixtures/example-incident --no-color
npx incidentsutra analyze --input fixtures/example-incident --out report --synthetic
npx incidentsutra verify  --report report/incident-report.json
```

`triage` prints a short plain summary on the terminal. `analyze` writes the HTML report. The two-event snapshot used in tests looks like this:

```text
Time: 2026-06-01T03:00:00.000Z -> 2026-06-01T03:01:00.000Z
Services: checkout
Events: 2. Changes: 0.
Top hypotheses (unconfirmed):
- R-LAT-001 Pre-existing defect or coincidental alert noise for checkout. Disconfirm: No prior occurrences of the signature (not run)
- R-ALT-001 Independent service or dependency problem affecting checkout. Disconfirm: Evidence tying the errors to a specific supplied change
Gaps: missing_metrics, missing_traces, missing_changes
Export next: incidentsutra export --to github-issue
HTML: pass --out to write incident-report.html
No cause is confirmed.
```

Open `report/incident-report.html` in a browser. Prefer a checkout? `git clone https://github.com/shahvatsalofficial/IncidentSutra-AI && cd IncidentSutra-AI && npm run demo`.

A pre-generated sample (synthetic data) is committed in [`examples/reports/demo`](examples/reports/demo): [HTML](examples/reports/demo/incident-report.html) · [Markdown](examples/reports/demo/incident-report.md) · [JSON](examples/reports/demo/incident-report.json) · [postmortem draft](examples/reports/demo/postmortem-draft.md).

## What it does (and refuses to do)

| It does | It will not |
|---|---|
| Parse JSON, JSONL, CSV, gzip, nginx combined, Docker JSON, and OTLP logs, metrics and spans. Default time is RFC3339; other shapes need a flag. Sort by instant and keep nanoseconds | Guess a time zone, or claim wall-clock order proves causal order |
| Give every fact an evidence ID, source file, record number and SHA-256 | Present a hash as a signature or chain of custody |
| Offer several unconfirmed hypotheses (change, dependency, saturation, datastore, latent defect, unknown), each with *what must be true*, support, **contradictions**, and what would disconfirm it | Say a deployment "caused" an outage because it happened first |
| Record missing metrics, traces and change records as **unknown**, never fabricate them | Invent impact numbers, probabilities or "97% root cause" scores |
| List read-only diagnostics with permission, cost and expected result, all marked **not run** | Restart, roll back, page, post to a status page, or touch production |
| Mask common secrets and personal data (best effort) and report counts | Claim to be DLP, or promise nothing sensitive remains |

## Reports you get

`analyze` writes: `incident-report.html` · `incident-report.md` · `incident-report.json` · `postmortem-draft.md` · `hypothesis-register.md` · `normalized-events.jsonl` · `incident-timeline.json` · `provenance.json` (+ `ingestion-errors.json` when records are rejected). The HTML report is a single file with no scripts, a strict Content-Security-Policy, light/dark themes, print styles, an accessible SVG timeline with a table alternative, and a legend that separates **observed**, **inferred**, **unknown** and **not run**.

`audit` writes `audit-report.html`, `.md` and `.json`.

## Proof, not promises

Everything below is reproducible with one command. Numbers come from real runs, recorded in [`documents/IncidentSutra-AI/evidence`](documents/IncidentSutra-AI/evidence).

| Evidence | Result | Reproduce |
|---|---|---|
| Automated tests (`node:test`) | 395 pass, 0 fail on Node 24 / Windows ([test-results](documents/IncidentSutra-AI/test-results.md)) | `npm test` |
| Automated self-audit | 20 checks, see [audit report](documents/IncidentSutra-AI/evidence/audit/audit-report.html) | `npx incidentsutra audit --out audit` |
| Synthetic benchmark | 26 incident case families, see [07-independent-audit](documents/IncidentSutra-AI/07-independent-audit.md) | `npx incidentsutra benchmark` |
| Real-incident replay | Cause in the hypothesis list for 21 of 30 synthetic cases. False-confidence rate 0. Unknown-honesty rate 1. Reviewer [vatsalshah-ai](https://github.com/vatsalshah-ai) signed the labels on 2026-12-11. Not a usability study and not a certification. Table: [18-real-incidents](documents/IncidentSutra-AI/18-real-incidents.md) | `npx incidentsutra benchmark --corpus real` |
| Redaction corpus | 14 synthetic secret classes, none leak into any output | audit check A06 |
| Prompt-injection corpus | 6 hostile payloads change nothing | audit check A08 |
| Tamper detection | 6 of 6 mutations caught by `verify` | audit check A10 |
| Static scan | Outbound HTTP modules stay in the connector and the loopback server. | audit check A09 |
| Dependencies | 0 runtime, 0 dev | `npm ls` |
| CI matrix | Ubuntu and Windows on Node 20, 22, 24; macOS on Node 24 | [Actions](https://github.com/shahvatsalofficial/IncidentSutra-AI/actions) |

<!-- claims:start -->
| Id | Claim | Evidence |
|---|---|---|
| C01 | The offline entry refuses serve, connect, intel update, secrets watch, and network flags. | tests/supply.test.mjs |
| C02 | A static scan fails when product code calls fetch, a split fetch, node:dns, process.binding, eval, or a dynamic import outside the opt-in files. | packages/core/supply.mjs |
| C03 | Outbound HTTP modules stay in the connector and the loopback server. | packages/core/audit.mjs |
| C04 | Redaction is best effort and is not data-loss prevention. | packages/core/audit.mjs |
| C05 | A matching report digest is intact-but-unsigned and is not a signature. | packages/core/analyze.mjs |
| C06 | The evaluator does not mark a hypothesis confirmed. | packages/core/analyze.mjs |
| C07 | The default policy denies network, exec, remote write, and auto-mitigation. | policies/default.json |
| C08 | The local API binds to 127.0.0.1, requires a bearer token, and answers GET only. | packages/core/audit.mjs |
| C09 | Ingest does not follow symlinks. | packages/core/audit.mjs |
| C10 | Ingest enforces event and byte caps. | packages/core/audit.mjs |
| C11 | Prompt-injection text in a log is not executed. | packages/core/audit.mjs |
| C12 | HTML output escapes hostile markup. | packages/core/audit.mjs |
| C13 | Changing a report after it is written fails verification. | packages/core/audit.mjs |
| C14 | The package declares zero runtime and zero dev dependencies. | tests/security.test.mjs |
| C15 | The benchmark cases are synthetic. | packages/core/benchmark.mjs |
| C16 | The self-audit is not a third-party certification. | packages/core/audit.mjs |
| C17 | Sigstore keyless signing is not implemented in the CLI. | packages/cli/index.mjs |
| C18 | Native activation in Cursor, Claude, Codex, Gemini, and Copilot is not tested. | packages/core/audit.mjs |
| C19 | There is no independent security review of the connectors. | SECURITY.md |
| C20 | OpenSSF Gold is not claimed. | CHANGELOG.md |
| C21 | The package has no preinstall, install, or postinstall script. | package.json |
| C22 | self-verify exits 2 when a shipped file hash changes. | tests/supply.test.mjs |
| C23 | GitHub Actions in this repository are pinned to full commit SHAs. | tests/workflows.test.mjs |
| C24 | The package requires Node.js 20 or newer. | package.json |
| C25 | The license is Apache-2.0. | LICENSE |
| C26 | Hindi, Spanish, Portuguese, Japanese, and German catalogs are drafts and need review. | packages/i18n/messages.mjs |
<!-- claims:end -->

## Verify this package

```bash
npm view incidentsutra dist.integrity
npm view incidentsutra dist.attestations
npx incidentsutra self-verify
```

`self-verify` prints `OK` when shipped files match `integrity-manifest.json`. A changed file exits 2. npm provenance is added at publish. Sigstore keyless signing is not implemented in the CLI.

**Honest limits of that proof.** The audit is an automated *self*-audit, not a third-party certification. Benchmark labels are synthetic and written by the author, so they show internal consistency, not real-world accuracy. The 30-case public-incident replay is synthetic. github.com/vatsalshah-ai signed the labels on 2026-12-11. That sign-off is not a certification. Connector tests use a local mock. No production endpoint has been called. Native skill activation in each IDE is untested. A usability study has not been run (n=0). See [`documents/IncidentSutra-AI/07-independent-audit.md`](documents/IncidentSutra-AI/07-independent-audit.md).

## Commands

```text
incidentsutra analyze   --input <file|dir> --out <dir> [--window-minutes 15] [--synthetic] [--max-events N] [--max-bytes N] [--time-format rfc3339|epoch-s|epoch-ms|epoch-ns|apache|syslog] [--allow-space-time] [--assume-offset ±HH:MM] [--assume-year YYYY] [--keep-network-ids] [--force]
incidentsutra verify    --report <incident-report.json> [--input <original telemetry>] [--key public.pem] [--signature file.sig] [--require-signature]
incidentsutra sign      --report <incident-report.json> --key private.pem
incidentsutra compare   --baseline <a.json> --candidate <b.json>
incidentsutra redact    --input <file|dir>            counts of masked values, never the values
incidentsutra audit     [--out <dir>]                 automated self-audit (JSON, MD, HTML)
incidentsutra benchmark [--out <dir>] [--corpus real]  26-case synthetic benchmark; --corpus real adds the 30-case replay
incidentsutra skills list | install --host claude|cursor|antigravity|codex|gemini|copilot|agents --project <dir>
incidentsutra serve     --report <json> [--port 0]    loopback, bearer-token, GET-only
incidentsutra doctor [--bench] [--offline-proof] | self-verify | migrate-report --report <json> [--out <file>] | --version
incidentsutra collect [--input <file|dir>]
incidentsutra check record --hypothesis <id> --check <name> --result supports|contradicts|inconclusive --ledger <file>
incidentsutra triage --input <file|dir> [--out <dir>] [--format text|json] [--no-color]
incidentsutra explain <rule-or-id> --report <incident-report.json>
incidentsutra export --report <json> --to github-issue|jira|confluence|notion|plain
incidentsutra blast --input <file|dir>
incidentsutra connect --kind prometheus|loki|sentry|cloudwatch|elasticsearch|opensearch|grafana --base-url <https-url> [--query <text>] [--execute]
incidentsutra completion bash|zsh|fish|powershell
incidentsutra skills doctor | update | uninstall --host <host> --project <dir>
```

`analyze --ledger <file>` adds a "What we ruled out" section. `compare --format html` prints a diff page. `redact --share-safe` needs `--report`, `--policy`, `--key`, and `--out`. `sign` also writes an `.intoto.json` statement. `benchmark --corpus real` adds the public-incident replay. `verify --identity` exits 2: Sigstore keyless verify is not in this tool.

Exit codes: `0` ok · `1` usage or runtime error · `2` verification, audit or benchmark failed. The CLI prints no ANSI color. `NO_COLOR` and `--no-color` are accepted. An unknown command suggests the nearest name when it is close.

## Input format

One event per record; `timestamp` must be RFC3339 with `Z` or `±HH:MM`.

```jsonl
{"timestamp":"2026-11-10T19:52:00Z","type":"deploy","service":"checkout","message":"release 2.7.1","deploymentId":"checkout-2.7.1"}
{"timestamp":"2026-11-11T01:24:00+05:30","type":"alert","service":"checkout","severity":"critical","message":"error budget burn"}
```

Default time is strict RFC3339 (`Z` or `±HH:MM`). Opt in for other shapes: `--allow-space-time`, `--time-format epoch-s|epoch-ms|epoch-ns|apache|syslog`, `--assume-offset ±HH:MM`, `--assume-year YYYY`. An assumed offset is written under unknowns. It is never applied silently.

OTLP `resourceLogs`, `resourceMetrics` (gauge, sum, histogram) and `resourceSpans` (span plus events) are accepted, including array and key/value attributes. Also: JSONL, CSV with `,` `;` tab or `|`, nginx combined `.log` lines, Docker JSON logs, and `.gz`. An unrecognized JSON object names the keys it saw.

| Limit | Default | What happens |
|---|---|---|
| Bytes read per file | 2 MB (`--max-bytes`, max 512 MB) | Later bytes are not read. The report is `partial` |
| Events kept | 5,000 (`--max-events`, max 1,000,000) | Later records are counted, not loaded |
| Files | 100 | The run stops with an error |
| Symlinks | never followed | The path is skipped or rejected |

Output directories are created mode `0700` and files `0600` on Linux and macOS. Windows does not rewrite ACLs. A non-empty `--out` needs `--force`. A symlinked output path is refused.

## Intel: know the latest without Googling

IncidentSutra Intel adds **signed, offline knowledge packs** (`incidentsutra.intel.v1`) so you can check advisories, end-of-life dates, and provider incidents without sending logs to the internet:

```bash
npx incidentsutra intel ask --cve CVE-2024-43796
npx incidentsutra intel verify --pack examples/intel/sample-pack.json --key examples/intel/sample-pack.pub.pem --require-signature
npx incidentsutra analyze --input fixtures/intel-demo --out report --intel examples/intel/sample-pack.json --security --synthetic
```

- **Observed vs Intel:** every report separates **Observed in your logs** from **Intel (external, dated)** and shows the pack age.
- **Air-gapped friendly:** `intel import` installs a pack from USB or an internal artifact store with rollback and staleness checks. Only `intel update` (opt-in `--allow-network`, allowlisted host, mandatory Ed25519 signature) opens a socket.

### Stack seen in your data (66+ rules)

`incidentsutra stack --input <path>` detects 66 runtimes, frameworks, databases, proxies, queues, and orchestrators (Node.js, Python, Java, Go, Rust, .NET, PHP, Ruby, Express, Next.js, Django, Flask, Spring, Laravel, Nginx, HAProxy, Envoy, PostgreSQL, MySQL, MongoDB, Redis, Elasticsearch, Kafka, Pulsar, Kubernetes, etcd, TiDB, InfluxDB, and more). A product name mentioned inside a message is never treated as a version. Advisory matches (`R-ADV-001`) are always labelled **possible** with the exact version-range test shown.

### Cloud ready

Detects AWS, Azure, and GCP environments, multi-region and multi-cloud spread, 15 audit-log indicators (IAM, KMS, CloudTrail, Azure RBAC, GCP IAM), and 7 Kubernetes pod failure reasons (`CrashLoopBackOff`, `OOMKilled`, `ImagePullBackOff`, `FailedScheduling`, etc.). Provider incident overlap (`R-PRV-001`) always separates what was **observed** from what the **provider said**.

### Leaked a key? 60-second guide

```bash
npx incidentsutra publish-check --path .
npx incidentsutra secrets scan --path .
```

- Scans with **58 provider detectors** (AWS, GitHub, Stripe, Slack, OpenAI, Anthropic, Google, npm, Twilio, SendGrid, Mailgun, Cloudflare, Supabase, private keys, and more).
- Validates GitHub and npm CRC32-base62 checksums, filters low-entropy noise and `EXAMPLE` placeholders, and **never prints a secret** (only `first4***last2` and a SHA-256 prefix).
- `publish-check` exits `2` on real findings for pre-commit or CI gates, and prints provider-specific audit and revocation runbooks.
- Optional k-anonymity leak watch (`secrets watch --allow-network --endpoint <https-url>`) sends only the first 5 hex characters of SHA-256. `--verify-live` is not implemented.

### Reliability vs security

Pass `--security` to `analyze` to run **30 data-driven rules** in `rules/security/*.json` mapped to MITRE ATT&CK technique ids (auth, web, cloud, exfil, persistence, evasion). When indicators appear, the report adds a **"Could this be a security incident?"** fork (`R-SEC-001`) with preserve-evidence guidance. Findings are **indicators only** — never "breach confirmed".

### Version health (end-of-life drift)

When an Intel pack is loaded, `stack` and `analyze` calculate UTC calendar days since end-of-life and show upgrade targets. Output states **"no longer receives fixes"** and never claims a component is vulnerable from its EOL date alone.

### Use with AI assistants (read-only MCP server)

`incidentsutra mcp --pack <pack.json>` exposes 6 read-only tools (`stack`, `advisories`, `eol`, `provider_incidents`, `explain_hypothesis`, `redaction_status`) over stdio JSON-RPC 2.0 (`2024-11-05`) with a 16,000-character output cap and `dataIsUntrusted: true` on every response. Also available from the CLI: `brief`, `watch`, and `ask`.

Copy-paste MCP config (Claude Desktop / Claude Code / Cursor — Codex, Gemini CLI, and Copilot MCP integration is **not** tested in CI):

```json
{
  "mcpServers": {
    "incidentsutra": {
      "command": "npx",
      "args": ["-y", "incidentsutra", "mcp", "--pack", "examples/intel/sample-pack.json"]
    }
  }
}
```

### Where the data comes from and under which licence

Every Intel pack carries a fail-closed provenance manifest: source URL, SPDX licence (`CC0-1.0`, `CC-BY-4.0`, `MIT`, `Apache-2.0`, `US-Gov-Public-Domain`, or `LicenseRef-Author-Synthetic`), retrieval date, SHA-256 of the raw bytes, and attribution. The pack builder refuses any source without an allowed licence and generates `THIRD_PARTY_NOTICES.md` per pack.

## Agent Skills for your AI coding tool

20 role-specific skills (timeline builder, change detector, hypothesis tester, evidence ledger, privacy guardian, postmortem writer and more) install **project-locally** and never overwrite existing files:

```bash
npx incidentsutra skills install --host claude --project .
```

Roles are instructions, not 20 running models. 13 are backed by CLI behaviour; 7 are honest guidance-only procedures (see [`docs/AGENT_CATALOG.md`](docs/AGENT_CATALOG.md)). Copying files is tested; whether each IDE auto-discovers them is **not** tested (see [`compatibility-matrix.json`](compatibility-matrix.json)).

## Security, privacy and legal

- **Offline unless you opt in.** `analyze`, `triage` and `benchmark` do not open a socket. `serve` binds `127.0.0.1` only. `connect` prints the query and stops unless you pass `--execute`. That path lives in `packages/connectors`, refuses private and metadata addresses, does not follow redirects, and reads the token from the environment. `policies/default.json` still sets `"network": false`. Outbound HTTP modules stay in the connector and the loopback server. The offline entry `incidentsutra-offline` refuses network commands. The full binary keeps them so existing scripts keep working.
- **Optional visit count.** This docs site can use Google Tag Manager (`GTM-5Q3XHSL2`) and Google Analytics 4 (`G-VZMW397WRF`) to count page views. The CLI still sends nothing. Decline keeps the trackers off. More: [privacy](documents/IncidentSutra-AI/06-security-privacy-legal.md).
- **Untrusted input.** Logs, runbooks and tickets are treated as data. Hostile text is escaped in HTML and Markdown and cannot change decisions.
- **Redaction is best effort.** It masks bearer tokens, JWTs, private keys, URL userinfo (including a password that contains `@`), `KEY=value` and quoted JSON values, the provider patterns in `packages/core/rules/secrets.json`, a high-entropy token next to a secret keyword, emails, IPv4, IPv6, MAC addresses, issuer-valid Luhn card numbers, US SSN/phone. Hidden Unicode is shown as `<U+XXXX>`. It does **not** catch personal names, street addresses, secrets with no keyword and low entropy, non-US IDs, or secrets split across fields. `--keep-network-ids` leaves IP and MAC addresses visible. **Sanitize exports upstream.**
- **Not a certification.** Output is advisory evidence for humans. It is not legal, compliance, security or SRE advice, and not a substitute for your incident commander.
- **Licence.** [Apache-2.0](LICENSE): free for personal and commercial use, provided *as is* without warranty (see sections 7 and 8). Third-party names are trademarks of their owners; no affiliation is claimed ([NOTICE](NOTICE), [THIRD_PARTY_NOTICES](THIRD_PARTY_NOTICES.md)).
- **Reporting vulnerabilities:** [SECURITY.md](SECURITY.md) and [security.txt](https://shahvatsalofficial.github.io/IncidentSutra-AI/.well-known/security.txt). **Conduct:** [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md). **Contributing:** [CONTRIBUTING.md](CONTRIBUTING.md). OpenSSF Gold is not claimed.

## Status

Working and tested: ingestion, UTC timeline, rule-based hypotheses with stable rule ids, reports, verification, redaction plus an optional share-safe policy, audit, the 26-case benchmark, a 30-case synthetic public-incident replay, the loopback API, and the skill installer. github.com/vatsalshah-ai signed the synthetic corpus labels on 2026-12-11. That sign-off is not a usability study and not a certification.
Opt-in and tested against a mock, not against a production endpoint: Prometheus, Loki, and Sentry queries via `connect`. Dry-run is the default.
Not implemented: OTel Collector connectors; LLM inference; calibrated confidence; a multi-tenant server; Sigstore keyless signing; verified native activation in every IDE; a usability study (the protocol is published, n=0). CloudWatch, Elasticsearch, OpenSearch, and Grafana have simplified GET query URLs only, not the vendor POST APIs. Optional Ed25519 detached signatures are implemented (`sign`, `verify --require-signature`). A matching digest without that signature is `intact-but-unsigned`. See [ROADMAP.md](ROADMAP.md) and [`docs/STATUS.md`](docs/STATUS.md). This is not a production incident controller and not an automatic root-cause engine.

## Call it from a workflow

One reusable workflow runs triage on files you already exported. It does not open an issue.

```yaml
jobs:
  scan:
    uses: shahvatsalofficial/IncidentSutra-AI/.github/workflows/reusable-incidentsutra.yml@v0.6.7
    with:
      command: triage
```

`publish-check --format sarif` writes a SARIF 2.1.0 file on the runner. Upload it only if you want Code Scanning. See [`examples/sarif-upload.yml`](examples/sarif-upload.yml).

`uses: shahvatsalofficial/IncidentSutra-AI@v1` builds a timeline in the job. The report upload stays off unless `artifact` is `true`. See [`examples/action-timeline.yml`](examples/action-timeline.yml).

A commit hook checks the staged files and does not use the network. Snippets are in [`docs/hooks.md`](docs/hooks.md). A weekly issue example is in [`examples/weekly-tracking-issue.yml`](examples/weekly-tracking-issue.yml). Copy it into `.github/workflows` only if you want that issue. This repository does not run that cron.

## Pull request comment

The default writes a short summary in the job log. It does not call GitHub.

Set `comment` to `true` to post one comment and edit that same comment on the next push. A fork, or a token that cannot write, keeps the job summary. Set `enabled` to `false` to skip the step. The text is size-capped. Common secrets are masked, and masking is best effort. The note does not confirm a cause.

```yaml
- uses: ./.github/actions/sticky-comment
  with:
    report: audit-report.json
    comment: 'false'
    artifact-url: https://example.invalid/incident-report
```

The same file is in [`examples/sticky-pr-comment.yml`](examples/sticky-pr-comment.yml). After this release, another repository can use `shahvatsalofficial/IncidentSutra-AI/.github/actions/sticky-comment@v0.6.6`.

## Documentation

Full documents live in [`documents/IncidentSutra-AI`](documents/IncidentSutra-AI/README.md), each as Markdown and styled HTML:
[Executive summary](documents/IncidentSutra-AI/01-executive-summary.md) · [Functional spec](documents/IncidentSutra-AI/02-functional-spec.md) · [Technical spec](documents/IncidentSutra-AI/03-technical-spec.md) · [Architecture](documents/IncidentSutra-AI/04-architecture.md) · [User guide](documents/IncidentSutra-AI/05-user-guide.md) · [Security, privacy and legal](documents/IncidentSutra-AI/06-security-privacy-legal.md) · [Independent audit](documents/IncidentSutra-AI/07-independent-audit.md) · [Agent catalogue](documents/IncidentSutra-AI/08-agent-catalog.md) · [Test results](documents/IncidentSutra-AI/test-results.md) · [FAQ](documents/IncidentSutra-AI/09-faq.md) · [Real-world scenarios](documents/IncidentSutra-AI/10-real-world-scenarios.md) · [Visual guide](documents/IncidentSutra-AI/11-visual-guide.md) · [Glossary](documents/IncidentSutra-AI/12-glossary.md).

## Brand

The logo is in `assets/` and the kit is in [`docs/brand`](docs/brand). Leave clear space. Do not recolour the mark or fill the three open rings. Light and dark lockups are the picture above.

## FAQ

The first ten questions match [`docs/faq.json`](docs/faq.json). The full set of 48 is on the [FAQ page](documents/IncidentSutra-AI/09-faq.md). A non-engineer has not reviewed them.

**What is IncidentSutra AI?** An offline tool that reads exported incident files. It writes a timeline, open causes, and a draft write-up.
**Who is it for?** On-call engineers, security responders, and people who use an AI coding tool. A manager can read the same report.
**Do I need an account?** No. The default path needs no account, no API key, and no sign-in.
**Does it find the root cause?** No. It lists possible causes and the facts against them, and a person still decides.
**Does the default path use the internet?** No. Analyze, triage, and the local API stay on your machine.
**Can it change production?** No. It does not restart, roll back, page, or edit live systems.
**Do I need Node.js?** Yes. You need Node 20, 22, or 24, with no added packages.
**What should I run first?** Run triage on a folder of exported files. The terminal says no cause is confirmed.
**Does it send my logs to a server?** No on the default path. Only connect --execute sends the query you named.
**Is masking complete?** No. It hides common secrets and some personal data, but names and street addresses can remain.

**Is this an AI that finds the root cause?** No. It builds evidence and *competing* explanations and refuses to confirm any. Confidence stays `undetermined`.
**Does it need an API key or internet?** Not for analyze, triage, benchmark, or the loopback API. `connect --execute` is the exception: it sends the query you asked for and reads a token from the environment.
**Can it connect to Prometheus, Loki or Datadog?** Prometheus, Loki, Sentry, CloudWatch, Elasticsearch, OpenSearch, and Grafana have a dry-run query builder. `--execute` is opt-in and tested only against a local mock. CloudWatch, Elasticsearch, OpenSearch, and Grafana use simplified GET paths, not the vendor POST APIs. Datadog is not built. You can still export sanitized data and analyze it offline.
**How is this different from an observability platform?** It does not collect or store telemetry. It reasons carefully about an exported slice and shows what is unknown.
**Which Node versions?** 20, 22 and 24.
**Why was my value masked?** The text matched a secret keyword (`password`, `token`, `secret`, `api_key`, a `_KEY` suffix), a known provider prefix, a URL userinfo, an issuer-valid card, or a high-entropy token sitting next to a keyword. Order ids that are not issuer-valid stay visible. Names and street addresses are not masked.

## Keywords

incident response, SRE, on-call, postmortem, blameless postmortem, root cause analysis, incident timeline, observability, OpenTelemetry, OTLP, deployment correlation, evidence-based, offline CLI, Agent Skills, Claude Code skills, Cursor, Codex, Gemini CLI, GitHub Copilot, privacy-first, no API key.

## Use as a library

```js
import {analyzeIncident, verifyReport} from 'incidentsutra';

const report = analyzeIncident({events});
if (!verifyReport(report).ok) throw new Error('report failed its own checks');
```

Types live in `incidentsutra.d.ts`. Stable fields and the two-minor deprecation window are in [STABILITY.md](STABILITY.md). `migrate-report` loads an `incidentsutra.report.v1` file, which is what 0.2 wrote, and recomputes the v2 digest.

## Contributing

Evidence-backed issues and pull requests are welcome. Never include real logs, tokens or customer data. The five-minute path is in [CONTRIBUTING.md](CONTRIBUTING.md). Run `npm run check` before opening a pull request. The site page is [Contribute](documents/IncidentSutra-AI/22-contribute.md).

Apache-2.0 · © 2026 Vatsal Shah
