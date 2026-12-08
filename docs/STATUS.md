# Implementation status (v0.3.0)

Source of truth for what works. Test and audit numbers are machine-written to `documents/IncidentSutra-AI/test-results.md` and `evidence/`.

**Working and tested:** offline JSON, JSONL, CSV, gzip, nginx combined, Docker JSON logs, and OTLP logs, metrics and spans; strict RFC3339 plus opt-in epoch, Apache and syslog time; deterministic evidence IDs and SHA-256 source hashes; duplicate handling inside and across files; partial reads when a file or event cap is hit; best-effort redaction with counts; rule-based competing hypotheses with contradictions and unexecuted read-only diagnostics; MD, HTML and JSON reports with an UNSIGNED badge; blameless postmortem draft; digest verification, optional Ed25519 detached signatures, and source re-hash; comparison; automated self-audit; 26-case synthetic benchmark; loopback bearer-token GET-only API; 20 generated role-specific skills and project-local installer.

**Limited:** correlation is rule-based and keyword-driven; there is no causal inference and no calibrated confidence (always `undetermined`). Redaction is best effort (known gaps listed in the audit). Benchmark labels are self-authored and synthetic. A matching digest is `intact-but-unsigned` until a detached Ed25519 signature is checked. POSIX output modes are `0700`/`0600`; Windows ACLs are not rewritten.

**Not implemented:** live observability connectors, LLM inference, multi-tenant server, Sigstore keyless signing, tested native skill activation in each IDE, accessible interactive console.

Do not describe this as a production incident controller or an automatic root-cause engine.
