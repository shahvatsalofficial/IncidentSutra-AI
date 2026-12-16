# API

> The library surface and which parts are stable.

```js
import {analyzeIncident, verifyReport} from 'incidentsutra';
```

`analyzeIncident` needs at least one event. `verifyReport` checks the digest, refuses a confirmed hypothesis, and refuses a decision other than `HUMAN_REVIEW_REQUIRED`.

Types are in `incidentsutra.d.ts`. A CI job runs `tsc --noEmit` against a consumer of the packed tarball. TypeScript is not a dependency of this package.

## Stability

Stable: `doctor`, `analyze`, `verify`, `triage`, `redact`, `audit`, `self-verify`, `migrate-report`, and the report fields `schema`, `reportId`, `timeline`, `hypotheses`, `decision`.

Experimental: `connect`, `intel update`, `secrets watch`, `mcp`, `ask`, `--interactive`, and non-English `--lang`. Draft translations need review.

A stable flag or field stays for two minor versions after it is marked deprecated. Removing it in the next minor is a break. `0.x` can still fix a defect in a minor bump. The full note is `STABILITY.md`.

## Old reports

`incidentsutra migrate-report --report old.json --out new.json` accepts `incidentsutra.report.v1` (the 0.2 schema id), sets `incidentsutra.report.v2`, and recomputes `reportId`. It does not confirm a hypothesis.
