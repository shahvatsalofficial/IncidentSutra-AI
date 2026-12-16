# Test evidence

> What CI runs, and what a score on this page is allowed to mean.

| Check | Where | Fail means |
|---|---|---|
| `node --test` | Ubuntu, Windows, macOS | A behavior test failed |
| Coverage gate | Ubuntu, Node 24 | Lines under 95, branches under 80, or functions under 90 |
| Mutation corpus | `scripts/mutation.mjs` | One of four token changes survived |
| Regex budget | `tests/quality.test.mjs` | A package regex did not finish in 200ms on a long input |
| Property checks | same file | A seeded secret survived redaction, or a timestamp parsed differently twice |
| Golden hash | `tests/golden/example-incident.sha256` | The example report changed |
| Packed install | Quality workflow | The tarball did not run `analyze` and `verify` |
| Offline entry | CI job `Offline proof` | A default command opened `connect` or `sendto`, or Node's permission model blocked a default command |

The mutation corpus is four replacements in `analyze.mjs` and `redact.mjs`. It is not a full-file mutation score and not a Stryker score. The last run is printed by `node scripts/mutation.mjs`. CI fails unless all four are killed.

Windows and macOS run the same `npm test` as Ubuntu. macOS is Node 24. Windows is Node 20, 22 and 24.

OpenSSF Gold is not claimed. A green Actions run is not a certification.
