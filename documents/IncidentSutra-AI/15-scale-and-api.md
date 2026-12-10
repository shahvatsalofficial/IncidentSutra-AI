# Scale and the local API

## Scale

| Limit | Default | What the report holds |
|---|---|---|
| Events | 5,000 (`--max-events`, hard stop 1,000,000) | The first records only. The rest are counted |
| Bytes per file | 2 MB (`--max-bytes`, hard stop 512 MB) | Later bytes are not read |
| JSONL | streamed line by line | A million-line file is not stored as a million events |
| JSON array | one document | Prefer JSONL for a large export |

`doctor --bench` times a 2,000-line sample and repeats this ceiling. CI runs the million-line fixture with a window of 100 events. There is no chart of a million points, because that would break the cap.

`blast --input <dir>` builds a read-only graph from caller and upstream attributes, names the first service with an error or alert, and groups repeated alert text. A burn rate for 5m, 1h, and 6h is computed only when events carry `sloTarget`. Otherwise the field says the data was not supplied.

## Local API

`serve` binds to `127.0.0.1`, accepts GET only, and requires a bearer token of at least 24 characters from `INCIDENTSUTRA_TOKEN`, `--token-file`, or `--print-token`.

| Route | Body |
|---|---|
| `/health` | process is up |
| `/v1/report` | the report |
| `/v1/summary` | summary and decision |
| `/v1/timeline` | timeline |
| `/v1/events` | events, or `{total, offset, events}` when `limit` is set |
| `/v1/hypotheses` | hypotheses |
| `/v1/gaps` | gaps |
| `/openapi.json` | OpenAPI 3.1 |

A long URI is rejected. A response over the byte budget is rejected. Repeat calls in the same second are rate-limited. `If-None-Match` returns 304. The access log is method, path, and status. It does not include the payload. Do not put this port on a public interface.

`connect --kind prometheus|loki|sentry|cloudwatch|elasticsearch|opensearch|grafana` is separate from `serve`. Without `--execute` it prints the query and does not open a socket. CloudWatch, Elasticsearch, OpenSearch, and Grafana use simplified GET paths, not the vendor POST APIs.
