# Real incident corpus

`reviewerSignOff` names [vatsalshah-ai](https://github.com/vatsalshah-ai), dated 2026-12-11, for the synthetic corpus labels. These are not copies of the public write-ups. The 30 cases are original synthetic events. The link on each row is a public summary. The postmortem text is not copied. This sign-off is not a usability study and not a certification.

## What the command measures

`incidentsutra benchmark --corpus real` replays these 30 cases through the incident analyzer. The JSON object `real` reports three rates. Each rate is a count divided by 30.

**Cause in top-k.** A case counts when its expected cause is a modeled kind and that kind appears among the hypotheses on the report. The modeled kinds are temporal correlation, dependency failure, resource saturation, and a datastore issue. A case whose expected kind is unmodeled does not count. The fields are `causeInTopK` and `causeInTopKRate`.

**False-confidence rate.** A case counts when any hypothesis has status `confirmed`. The field is `falseConfidenceRate`.

**Unknown-honesty rate.** A case counts when the hypotheses include `insufficient-evidence`. The field is `unknownHonestyRate`.

The same object sets `reviewerSignOff.login` to `vatsalshah-ai` and `reviewerSignOff.at` to `2026-12-11`. The limit line says the events are synthetic reconstructions and the postmortem text is not copied. The command does not download the linked pages.

## Every case

| Id | Title | Source URL | Licence note |
|---|---|---|---|
| `s3-index-typo` | Cloud storage index typo | `https://aws.amazon.com/message/41926/` | Original synthetic events. The link is a public summary. The postmortem text is not copied. |
| `gitlab-db-delete` | Database directory removed | `https://about.gitlab.com/blog/2017/02/10/postmortem-of-database-outage-of-january-31/` | Original synthetic events. The link is a public summary. The postmortem text is not copied. |
| `cdn-regex-cpu` | Regex CPU at a CDN | `https://blog.cloudflare.com/details-of-the-cloudflare-outage-on-july-2-2019/` | Original synthetic events. The link is a public summary. The postmortem text is not copied. |
| `github-storage` | Storage failover split | `https://github.blog/2018-10-30-oct21-post-incident-analysis/` | Original synthetic events. The link is a public summary. The postmortem text is not copied. |
| `cdn-config` | CDN config deploy | `https://www.fastly.com/blog/summary-of-june-8-outage` | Original synthetic events. The link is a public summary. The postmortem text is not copied. |
| `backbone-withdraw` | Backbone route withdrawal | `https://engineering.fb.com/2021/10/05/networking-traffic/outage/` | Original synthetic events. The link is a public summary. The postmortem text is not copied. |
| `leap-second` | Leap-second step | `https://en.wikipedia.org/wiki/Leap_second` | Original synthetic events. The link is a public summary. The postmortem text is not copied. |
| `dns-overload` | DNS provider overload | `https://en.wikipedia.org/wiki/2016_Dyn_cyberattack` | Original synthetic events. The link is a public summary. The postmortem text is not copied. |
| `expired-cert` | Expired certificate | `https://en.wikipedia.org/wiki/Certificate_authority` | Original synthetic events. The link is a public summary. The postmortem text is not copied. |
| `bad-agent-update` | Bad security-agent update | `https://en.wikipedia.org/wiki/2024_CrowdStrike-related_IT_outages` | Original synthetic events. The link is a public summary. The postmortem text is not copied. |
| `pool-exhaust` | Connection pool exhaustion | `https://en.wikipedia.org/wiki/Connection_pool` | Original synthetic events. The link is a public summary. The postmortem text is not copied. |
| `thundering-herd` | Thundering herd | `https://en.wikipedia.org/wiki/Thundering_herd_problem` | Original synthetic events. The link is a public summary. The postmortem text is not copied. |
| `retry-deploy` | Retry storm after a deploy | `https://en.wikipedia.org/wiki/Exponential_backoff` | Original synthetic events. The link is a public summary. The postmortem text is not copied. |
| `upstream-502` | Upstream 502 | `https://en.wikipedia.org/wiki/List_of_HTTP_status_codes` | Original synthetic events. The link is a public summary. The postmortem text is not copied. |
| `disk-full` | Disk full | `https://en.wikipedia.org/wiki/Disk_storage` | Original synthetic events. The link is a public summary. The postmortem text is not copied. |
| `migration-lock` | Migration lock wait | `https://en.wikipedia.org/wiki/Schema_migration` | Original synthetic events. The link is a public summary. The postmortem text is not copied. |
| `flag-rollout` | Feature-flag rollout | `https://en.wikipedia.org/wiki/Feature_toggle` | Original synthetic events. The link is a public summary. The postmortem text is not copied. |
| `third-party-timeout` | Third-party timeout | `https://en.wikipedia.org/wiki/Timeout_(computing)` | Original synthetic events. The link is a public summary. The postmortem text is not copied. |
| `memory-pressure` | Memory pressure | `https://en.wikipedia.org/wiki/Memory_leak` | Original synthetic events. The link is a public summary. The postmortem text is not copied. |
| `replica-lag` | Replica lag | `https://en.wikipedia.org/wiki/Replication_(computing)` | Original synthetic events. The link is a public summary. The postmortem text is not copied. |
| `canary` | Canary skew | `https://en.wikipedia.org/wiki/Software_deployment` | Original synthetic events. The link is a public summary. The postmortem text is not copied. |
| `gateway-reset` | Gateway connection reset | `https://en.wikipedia.org/wiki/Reverse_proxy` | Original synthetic events. The link is a public summary. The postmortem text is not copied. |
| `queue-backlog` | Queue backlog | `https://en.wikipedia.org/wiki/Queueing_theory` | Original synthetic events. The link is a public summary. The postmortem text is not copied. |
| `slow-query` | Slow query | `https://en.wikipedia.org/wiki/Query_optimization` | Original synthetic events. The link is a public summary. The postmortem text is not copied. |
| `rollback` | Rollback coincidence | `https://en.wikipedia.org/wiki/Rollback_(data_management)` | Original synthetic events. The link is a public summary. The postmortem text is not copied. |
| `clock-step` | Clock step with no pair | `https://en.wikipedia.org/wiki/Clock_drift` | Original synthetic events. The link is a public summary. The postmortem text is not copied. |
| `route-leak` | Route leak | `https://en.wikipedia.org/wiki/BGP_hijacking` | Original synthetic events. The link is a public summary. The postmortem text is not copied. |
| `tls-outage` | TLS outage | `https://en.wikipedia.org/wiki/Transport_Layer_Security` | Original synthetic events. The link is a public summary. The postmortem text is not copied. |
| `cache-stampede` | Cache stampede | `https://en.wikipedia.org/wiki/Cache_stampede` | Original synthetic events. The link is a public summary. The postmortem text is not copied. |
| `region-exit` | Region evacuation deploy | `https://en.wikipedia.org/wiki/Disaster_recovery` | Original synthetic events. The link is a public summary. The postmortem text is not copied. |
