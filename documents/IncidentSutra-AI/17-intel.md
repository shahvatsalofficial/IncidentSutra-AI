# IncidentSutra Intel

> External, dated knowledge packs — kept strictly separate from what was observed in your logs.

## Freshness and trust

Every Intel pack (`incidentsutra.intel.v1`) records its `asOf` date, SHA-256 digest, and optional detached Ed25519 signature (`.sig`).

- **Signed:** signature verified against a pinned public key.
- **Digest-only:** bytes match the digest, no signature checked.
- **Staleness gate:** default 14 days; reports show pack age relative to incident end.
- **Rollback guard:** `intel import` refuses an older `asOf` date unless `--force` is passed.
- **Air-gapped import:** move the `.json` and `.sig` over USB or an internal artifact store and run `incidentsutra intel import --pack <file> --key <pub.pem> --require-signature`.

## Stack fingerprinting (66 rules)

`incidentsutra stack --input <path>` detects 66 runtimes, frameworks, databases, proxies, queues, and orchestrators using deterministic banner and signature rules.

- A product name mentioned inside a log message is never treated as a version.
- Advisory matches (`R-ADV-001`) are always labelled **possible** and include the exact version-range test (`introduced`, `fixed`, `last_affected`) and CISA KEV links when present.

## Cloud ready

- Identifies AWS, Azure, and GCP environments, multi-region spread, and multi-cloud setups.
- Checks 15 cloud audit-log indicators (IAM, KMS, CloudTrail, Azure RBAC, GCP IAM) and 7 Kubernetes pod failure reasons (`CrashLoopBackOff`, `OOMKilled`, `ImagePullBackOff`, `FailedScheduling`, etc.).
- Provider incident overlap (`R-PRV-001`) always separates **observed** from **provider said**.

## Exposed keys (printable 60-second guide)

1. Run `npx incidentsutra publish-check --path .` (exits `2` on real keys; ignores `EXAMPLE` placeholders).
2. Review only the masked prefix (`first4***last2`) and SHA-256 prefix — IncidentSutra never prints a secret.
3. Follow the provider runbook printed by `secrets scan`: audit access logs for the exposure window, revoke the credential, and issue a narrower replacement.
4. For git history, pipe a `git log -p` dump into `incidentsutra secrets scan --git-log <file>`.
5. Opt-in k-anonymity leak watch (`secrets watch --allow-network --endpoint <https-url>`) sends only the first 5 hex characters of SHA-256. `--verify-live` is not implemented.

## Is it a breach? (decision tree)

Pass `--security` to `analyze` to evaluate 30 data-driven rules in `rules/security/*.json` mapped to MITRE ATT&CK technique ids:

1. **No security indicators matched:** stay on the standard reliability investigation path.
2. **One or more indicators matched (`R-SEC-001`):** treat as **indicator only** (never "breach confirmed").
   - Preserve raw logs, container images, and memory/disk snapshots before rotating or restarting.
   - Escalate to your security on-call or CSIRT with the report and evidence hashes.
   - Do not tip off a suspected actor in public channels.

## Version health (end-of-life drift)

End-of-life dates are evaluated using UTC calendar-day arithmetic across time zones. Output shows the EOL date, days since EOL, and upgrade target, and states **"no longer receives fixes"** — never claiming a vulnerability from EOL status alone.

## Ask your assistant (MCP)

Run `npx incidentsutra mcp --pack <pack.json>` for a read-only stdio JSON-RPC 2.0 (`2024-11-05`) MCP server with 6 tools (`stack`, `advisories`, `eol`, `provider_incidents`, `explain_hypothesis`, `redaction_status`), a 16,000-character output cap, and `dataIsUntrusted: true` on every response. CLI equivalents: `brief`, `watch`, and `ask`.

## Data sources and licences

| Source | Format | Allowed licence | Notes |
|---|---|---|---|
| CISA KEV | `cisa-kev` | `US-Gov-Public-Domain` / `CC0-1.0` | Known Exploited Vulnerabilities catalogue |
| endoflife.date | `endoflife` / `eol-bundle` | `MIT` | Unknown `eol: true` dates are dropped |
| OSV | `osv` / `osv-bundle` | `CC-BY-4.0` | Version ranges (`SEMVER` / `ECOSYSTEM`) |
| Statuspage | `statuspage` | `CC0-1.0` / `CC-BY-4.0` | Provider incident timelines |
| Synthetic sample | `native` | `LicenseRef-Author-Synthetic` | Demo pack in `examples/intel/sample-pack.json` |

The pack builder fails closed if any source lacks an allowed licence, HTTPS URL, SHA-256 digest, or attribution, and writes `THIRD_PARTY_NOTICES.md` alongside the pack.
