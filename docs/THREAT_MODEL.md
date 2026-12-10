# Threat model (v0.6.0)

Scope: the local CLI, the report generators, the loopback API, and the opt-in connector package. A team server does not exist. `connect` does not run unless `--execute` is passed.

| # | Threat | Control implemented | Evidence | Residual risk |
|---|---|---|---|---|
| T1 | Malicious or oversized input | default 2 MB and 5,000 events, then a partial report with a counted gap; 100 files; depth cap | `tests/trust.test.mjs`, audit A12 | Bytes above the cap are not read; a JSON array is still parsed whole |
| T2 | Symlink escape | symlinks skipped and reported; direct symlink input rejected | audit A13, ingest tests | Skipped on hosts that forbid symlink creation |
| T3 | Secret or PII leakage in outputs | best-effort redaction at ingest, counts reported | audit A06, `tests/trust.test.mjs` | Known gaps: names, addresses, unprefixed low-entropy secrets, non-US IDs, secrets split across fields |
| T4 | Prompt injection in logs or runbooks | text is data; never executed; decision fixed to HUMAN_REVIEW_REQUIRED; verifier rejects "confirmed" | audit A08, benchmark C19 | A downstream LLM that reads the report may still be influenced; skills tell it not to |
| T5 | XSS or markup injection in reports | HTML escaping, CSP with no scripts, Markdown cell sanitising | audit A07 | Viewer bugs outside this project |
| T6 | Timestamp confusion and clock skew | explicit offsets only, UTC normalisation, mixed-offset gap. Skew stays `unassessed` unless a parent/child span or a cross-host request/response pair exists, in which case the report says `estimated bounds` | ingest tests, `tests/release040.test.mjs`, benchmark C04/C05 | Bounds are not a correction. Missing pairs stay unassessed |
| T7 | Report tampering | digest in `reportId`, `verify`, optional Ed25519 `sign`, in-toto-style statement over the report bytes, source re-hash | audit A10, `tests/trust.test.mjs`, `tests/release040.test.mjs` | A recomputed digest is `intact-but-unsigned`. It is not authentic unless `--require-signature` and the detached signature check pass. Not Sigstore. `verify --identity` fails closed |
| T8 | False root-cause certainty | status always unconfirmed, confidence undetermined, contradictions listed | analysis tests, schema constants | Human over-reading |
| T9 | Unauthorized production action | default policy sets network, exec, and auto-mitigation false. Diagnostics stay `executed:false`. HTTP exists only in the loopback server and `packages/connectors/client.mjs` | audit A09, A19 | `connect --execute` is a deliberate exception. Humans still act outside the tool |
| T10 | Local API token theft or DNS rebinding | loopback bind, bearer token of 24+ chars, constant-time compare, Host allowlist, GET only | server tests, audit A11 | Any local process that knows the token can read the report |
| T11 | Supply-chain compromise | zero dependencies; npm provenance via OIDC release workflow | audit A18 | Node.js itself and GitHub Actions |
| T12 | SSRF, credential theft, cross-tenant access | `connect` is dry-run by default. `--execute` requires TLS except an explicit loopback test flag, denies private, link-local, and metadata addresses, pins the connection to the validated address (no DNS rebinding), blocks IPv4-mapped IPv6 and CGNAT, does not follow redirects, caps total time and bytes, and reads the token from the environment. The token is not written to the report | `tests/release040.test.mjs` | Tested with a local mock and a fake DNS lookup, not with a production cloud. Author self-review done in 0.4.1; no independent security review of this package has been recorded. Grafana, CloudWatch, Elasticsearch, and OpenSearch are query builders on the same dry-run / --execute client, tested with mocks not production, author self-review only, no independent security review recorded. No multi-user server |

Consult an independent security reviewer before any networked deployment.
