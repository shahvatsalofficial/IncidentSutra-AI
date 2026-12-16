# Security and disclosure

> How to report a problem, and the path data takes.

Report in private: https://github.com/shahvatsalofficial/IncidentSutra-AI/security/advisories/new

`/.well-known/security.txt` on this site points at the same form.

## Targets

Acknowledgement target: 7 days. Critical fix target: 14 days. High: 30 days. Moderate or low: 90 days. These are targets, not a contract and not an SLA. Only the latest `0.x` release receives fixes. Node.js 20 or newer is required. CI runs Node 20, 22 and 24.

## Data flow

```text
exported files
    |  untrusted
    v
ingest (caps, no symlink follow, best-effort mask)
    |
    v
analyze (hypotheses stay unconfirmed)
    |
    v
report files on disk (digest is intact-but-unsigned)
    |
    +--> optional serve on 127.0.0.1, bearer, GET only
    |
    +--> optional connect / intel update (explicit flag, separate from the offline entry)
```

STRIDE, in short, for that path:

| Threat | Where it shows up | What the tool does |
|---|---|---|
| Spoofing | A log line pretends to be a person or a host | The line stays data. No login. |
| Tampering | Someone edits a report or a package file | `verify` and `self-verify` fail closed |
| Repudiation | A digest is not a signature | The report says intact-but-unsigned |
| Information disclosure | Secrets in an export | Best-effort mask. Not data-loss prevention |
| Denial of service | A huge file or a slow pattern | Event and byte caps. Regex time budget in tests |
| Elevation | A log asks the tool to act | Nothing is executed. Production checks stay not run |

## Independent review

There is no independent security review of the connectors. Connectors already shipped as opt-in dry-run URL builders. A future review would read `packages/connectors` and `packages/intel/network.mjs` only. No budget is assigned. This page is not that review.

## Dry run

On 2026-12-16 the maintainer opened the private-advisory form, stopped on the draft screen, and filed nothing. No CVE was requested. A real report would be acknowledged, fixed on a branch, tagged, and then published as an advisory if a shipped version is affected.
