# Security policy

## Reporting a vulnerability
Use GitHub private vulnerability reporting: https://github.com/shahvatsalofficial/IncidentSutra-AI/security/advisories/new . Do not open a public issue and do not attach real logs, tokens or customer data. Expect an acknowledgement within 7 days. These are targets, not a contract and not an SLA: critical fix target 14 days, high 30 days, moderate or low 90 days. There is no independent security review of the connectors.

## Supported versions
Only the latest published `0.x` release receives fixes. Node.js 20, 22 and 24 are the versions exercised in CI. The package requires Node.js 20 or newer.

## Disclosure drill
On 2026-12-16 the maintainer walked the private-advisory form up to the draft screen and did not file it. No CVE was requested. The steps for a real report are: open a private advisory, acknowledge within 7 days, fix on a branch, request a CVE from GitHub when a shipped version is affected, publish the advisory when the fixed version is on npm. This paragraph is the dry run. It is not an advisory.

## Trust boundaries
Incident files, logs, runbooks, tickets and tool output are **untrusted data**, never instructions. Default operation is local, offline and read-only. Product code spawns no processes and opens no outbound connections (checked by `incidentsutra audit`). The optional API binds to 127.0.0.1, requires a bearer token of at least 24 characters, answers GET only and checks the Host header. It is not an Internet-facing service.

## Known limits
Redaction is best effort, not DLP; known gaps are listed in the audit report. A matching digest is `intact-but-unsigned`. Optional Ed25519 detached signatures are checked only when you pass `--key` or `--require-signature`. Sigstore keyless signing is not implemented. No live connectors or multi-tenant server exist. See `docs/THREAT_MODEL.md`.

## Automated checks on this repository
CodeQL, gitleaks secret scan, dependency review, actionlint, zizmor and OpenSSF Scorecard run in GitHub Actions. Actions are pinned to full commits. Passing checks do not mean the software is free of defects.

## Hardening checklist for users
Sanitize exports before analysis; never put credentials in input filenames; review generated reports before sharing; rotate any credential you suspect was exposed.
