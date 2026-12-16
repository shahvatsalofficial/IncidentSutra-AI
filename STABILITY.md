# Stability

Created by Vatsal Shah. This is the compatibility promise for the CLI and the report schema.

## Commands

Stable: `doctor`, `analyze`, `verify`, `sign`, `compare`, `redact`, `audit`, `benchmark`, `triage`, `self-verify`, `migrate-report`.

Experimental: `connect`, `intel update`, `secrets watch`, `serve`, `mcp`, `ask`, `brief`, `watch`, `--interactive`, and `--lang` other than `en`. Experimental commands can change in a minor release. Draft translations need review.

## Report fields

Stable: `schema`, `reportId`, `mode`, `summary`, `events`, `timeline`, `hypotheses`, `decision`, `checks`.

A hypothesis `status` of `confirmed` is rejected by `verify`. `decision.status` stays `HUMAN_REVIEW_REQUIRED`.

Experimental: `intel`, `ruledOut`, and locale banners.

## Deprecation

A stable command, flag or field is marked deprecated for two minor versions before removal. Example: deprecated in 0.7, still present in 0.8, removable in 0.9. A defect fix can ship in a patch or a minor bump. The schema id in `packages/core/meta.mjs` must change in the same commit as a byte change to `schemas/*.schema.json`. `npm run check:schema` enforces that.

## Migration

`incidentsutra migrate-report` reads `incidentsutra.report.v1` and writes `incidentsutra.report.v2` with a new digest. 0.2 reports used the v1 id.
