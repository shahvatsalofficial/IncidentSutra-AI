# Pick your stack

`incidentsutra collect` prints twelve templates. The tool does not run them. Copy one into your own shell, export the result, then `analyze` the files.

| Stack | Template |
|---|---|
| Kubernetes | `kubectl logs <pod> -n <ns> --since=1h` |
| journald | `journalctl -u <unit> --since "1 hour ago" -o json` |
| Docker | `docker logs --since 1h <container>` |
| CloudWatch | `aws logs filter-log-events --log-group-name <group> --start-time <ms>` |
| Google Cloud Logging | `gcloud logging read "resource.type=gce_instance" --freshness=1h` |
| Azure Monitor | `az monitor log-analytics query -w <workspace> --analytics-query "search * \| take 100"` |
| Loki | `{job="<job>"} \|= "<text>"` |
| Splunk | `index=<index> earliest=-1h` |
| Datadog | `service:<service> status:error` |
| Grafana | `{job="<job>"} \| json` |
| Sentry | `is:unresolved level:error` |
| Prometheus | `sum(rate(http_requests_total{job="<job>"}[5m]))` |

`collect --input <dir>` also prints a readiness checklist: onset window, change records, metrics, traces, both sides of a dependency, and clock sync. The score is checks met divided by six. It is not a probability and not a certificate. Clock sync is met only when the report's time trust is `high`.
