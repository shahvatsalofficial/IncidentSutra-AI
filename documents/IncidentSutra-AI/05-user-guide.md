# User guide

<!-- flow:oncall -->

## 1. Install

Nothing to install for a one-off run:

```bash
npx incidentsutra --version
```

The first useful summary is one command. It prints plain text and does not write a report:

```bash
npx incidentsutra triage --input fixtures/example-incident --no-color
```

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

That sample is the two-event snapshot from the tests. It is the same text on a narrow screen and a wide one. A usability test with five people unfamiliar with the tool has not been run.

Or clone: `git clone https://github.com/shahvatsalofficial/IncidentSutra-AI`, then `npm run doctor`. Node.js 20 or newer is required. No API key. The default commands do not use the network. `connect --execute` does, and only when you pass that flag.

## 2. Prepare your data

1. Export a **small, relevant window** of logs, alerts, metrics and deployment records (JSON, JSONL or CSV).
2. **Sanitize upstream.** Remove credentials and personal data at the source. Built-in redaction is a safety net only.
3. Make sure every record has an RFC3339 timestamp with an offset, for example `2026-11-10T19:52:00Z` or `2026-11-11T01:22:00+05:30`.
4. Put the files in one folder. Do not include symlinks.

Example JSONL:

```jsonl
{"timestamp":"2026-11-10T19:52:00Z","type":"deploy","service":"checkout","message":"release 2.7.1","deploymentId":"checkout-2.7.1"}
{"timestamp":"2026-11-10T19:54:00Z","type":"alert","service":"checkout","severity":"critical","message":"error budget burn"}
{"timestamp":"2026-11-10T19:55:00Z","type":"metric","service":"checkout","message":"p95","attributes":{"p95_ms":2100,"error_rate_pct":8}}
```

## 3. Analyze

```bash
npx incidentsutra analyze --input ./export --out ./report
```

Add `--window-minutes 30` to widen the change-to-error window (1 to 120, default 15). Add `--synthetic` for demos so the HTML shows a banner.

Open `report/incident-report.html`. Read in this order: Summary, Timeline, Hypotheses, **Evidence gaps**, Ingestion quality.

## 4. How to read the report

| Chip | Meaning |
|---|---|
| observed | Present in an imported record; has an evidence ID |
| inferred | A hypothesis from observed records; never confirmed |
| unknown | Data not supplied; absence is not evidence of health |
| not run | A check deliberately not executed |

For each hypothesis ask: What would have to be true? What contradicts it? Which read-only check separates it from the others? Click an evidence ID to jump to the timeline row.

<!-- flow:read -->

## 5. Verify before sharing

```bash
npx incidentsutra verify --report report/incident-report.json --input ./export
```

Exit code 2 means a changed report or changed source files. The digest catches accidents, not a determined forger.

## 6. Check what was masked

```bash
npx incidentsutra redact --input ./export
```

Counts only. Then read the HTML yourself for names, addresses and unprefixed secrets, which are **not** masked.

## 7. Write the postmortem

Open `postmortem-draft.md`. Fill every `TODO (human)`: impact, what responders did, lessons, action items with owners. Keep it blameless.

## 8. Compare two runs

```bash
npx incidentsutra compare --baseline before/incident-report.json --candidate after/incident-report.json
```

## 9. Use the skills in your AI coding tool

```bash
npx incidentsutra skills install --host claude --project .
```

Hosts: `claude`, `cursor`, `antigravity`, `codex`, `gemini`, `copilot`, `agents`. Existing files are never overwritten. `skills update` and `skills uninstall` also refuse a file you have edited. Ask the assistant to start with `incidentsutra-prime`. Whether the host auto-discovers the skills depends on its version and is not verified here.

## 10. Read the report over HTTP (optional, local)

```bash
export INCIDENTSUTRA_TOKEN="$(node -e "console.log(require('crypto').randomBytes(24).toString('hex'))")"
npx incidentsutra serve --report report/incident-report.json
curl -H "Authorization: Bearer $INCIDENTSUTRA_TOKEN" http://127.0.0.1:<port>/v1/summary
```

Loopback only, GET only. Do not expose it. `--token-file` reads the token from a file (mode `0600` on POSIX). `--print-token` prints a random token once on stderr. `/v1/events?offset=0&limit=50` pages the events. `/openapi.json` is the contract. The access log records method, path, and status, not the body.

## 11. GitHub and a commit hook

These stay on your files. None of them opens a network call unless you copy an example and turn it on.

- Another workflow can call `.github/workflows/reusable-incidentsutra.yml`. It runs `triage` or `analyze` and returns the first line.
- `publish-check --format sarif` writes a SARIF 2.1.0 file. The secret value is not in that file. Upload it to Code Scanning only if you want that.
- `uses: shahvatsalofficial/IncidentSutra-AI@v1` builds a timeline in the job. The report upload stays off unless `artifact` is `true`.
- A pre-commit hook checks the named files and stays under 3 seconds on a normal commit. Snippets are in `docs/hooks.md`.
- A weekly tracking-issue example lives in `examples/`. This repository does not run that cron.

## 12. Advisories, install archives, and the editor

`intel ask --cve CVE-2024-43796` reads the signed snapshot in this repository. It does not open a network call. The reply says whether the id is in the bundled CISA KEV list, whether OSV lists it, and how many days old the snapshot is.

A weekly workflow, `.github/workflows/advisory-snapshot.yml`, downloads public KEV, end-of-life, and OSV data, signs a new snapshot, and uploads it as an artifact. It does not commit that snapshot and it does not open an issue. The command you run locally still uses the snapshot already in the repository.

`npm install -g incidentsutra` is the install line on Windows, macOS, and Linux. Release archives are Node launchers. They are not native executables. Homebrew, Scoop, and winget manifests are in `packaging/` and are not published to those catalogs.

The VS Code extension reads one local report and fills the Problems panel. It is not listed on the VS Code Marketplace or Open VSX.

## Troubleshooting

| Symptom | Cause and fix |
|---|---|
| `Timestamp must be RFC3339...` or a suggested flag | The default is strict. Retry with the flag the error names (`--allow-space-time`, `--time-format`, `--assume-offset`) |
| `Invalid calendar date` | The date does not exist (for example Feb 30). Fix the source |
| Report says `truncated_input` | The file or the event count passed the cap. Raise `--max-bytes` or `--max-events`, or export a smaller window. Exit code stays 0 |
| `Output directory is not empty` | Pass `--force` or pick a new directory |
| Many `invalid_records` gaps | Open `ingestion-errors.json` |
| `Refusing to overwrite existing skill` | Skills are already installed; delete the old copy first if you want to replace it |
| Symlink input rejected | Copy real files into a plain folder |

## Large incidents

A file bigger than `--max-bytes` (default 2 MB) or a stream longer than `--max-events` (default 5,000) does not abort the run. The first records are kept, the rest are counted, and the report includes a `truncated_input` gap. JSONL is read line by line so a million-line file does not have to sit in memory as a million events. A single JSON array is parsed as one document, so prefer JSONL for large exports. Raise the caps only as far as the machine can hold: `--max-bytes` stops at 512 MB and `--max-events` at 1,000,000.

## Supported inputs

```bash
# OTLP logs, metrics or spans saved from a collector
npx incidentsutra analyze --input otlp.json --out report

# nginx combined log
npx incidentsutra analyze --input access.log --out report

# syslog lines have no year; the year is an assumption
npx incidentsutra analyze --input syslog.log --time-format syslog --assume-year 2026 --out report

# gzip is read through, then parsed as the inner extension
npx incidentsutra analyze --input events.json.gz --out report
```

CSV separators are sniffed from the header (comma, semicolon, tab, or `|`). A UTF-8 BOM is ignored. Docker JSON log lines (`{"log":"...","time":"..."}`) are accepted in `.log` and `.txt` files. Text that matches none of these is skipped and named in the report.

## Do and do not

Do review every hypothesis, collect disconfirming evidence, and let your incident commander decide. Do not paste the report into a public ticket without review. Do not treat "no gaps" as "complete data".
