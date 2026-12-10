# Roadmap

Honest status: **shipped** means implemented and covered by tests; **planned** means not started.

| Phase | Scope | Status |
|---|---|---|
| P0 | JSON/JSONL/CSV/OTLP-log ingest, UTC timeline, hypotheses, MD/HTML/JSON reports, verify, redaction, audit, benchmark, loopback API, skill installer | shipped (0.2.x) |
| P1 | Prometheus and Loki read-only queries, dry-run by default, mock-server tests. Sentry is included. More provider patterns in `rules/secrets.json` shipped in 0.3.0 | shipped as opt-in `connect` (mock only) |
| P2 | OTel collector ingest, sampled-trace uncertainty, trace joins | planned |
| P3 | Jaeger read-only connector. Grafana, CloudWatch, Elasticsearch, and OpenSearch have simplified GET query URLs only, not the vendor POST APIs | partial |
| P4 | Optional local-model hypothesis synthesis with calibration against an independently labelled benchmark | planned |
| P5 | Accessible investigation console tested with Playwright and axe-core | planned |
| P6 | Authenticated team server (RBAC, retention, audit log), signed evidence export, independent security review | planned |
| P7 | Verified native activation per IDE and version; published compatibility evidence | planned |

`connect` exists and stays dry-run unless `--execute`. It has not been pointed at a production endpoint. No model call and no server beyond loopback exist.
