# Trust

> Every claim below has a file in this repository. A missing file fails `npm run check:claims`.

This page is not a certification. OpenSSF Gold is not claimed. The self-audit is not a third-party certification. There is no independent security review of the connectors.

## Claim to proof

| Id | Claim | Evidence |
|---|---|---|
| C01 | The offline entry refuses serve, connect, intel update, secrets watch, and network flags. | tests/supply.test.mjs |
| C02 | A static scan fails when product code calls fetch, a split fetch, node:dns, process.binding, eval, or a dynamic import outside the opt-in files. | packages/core/supply.mjs |
| C03 | Outbound HTTP modules stay in the connector and the loopback server. | packages/core/audit.mjs |
| C04 | Redaction is best effort and is not data-loss prevention. | packages/core/audit.mjs |
| C05 | A matching report digest is intact-but-unsigned and is not a signature. | packages/core/analyze.mjs |
| C06 | The evaluator does not mark a hypothesis confirmed. | packages/core/analyze.mjs |
| C07 | The default policy denies network, exec, remote write, and auto-mitigation. | policies/default.json |
| C08 | The local API binds to 127.0.0.1, requires a bearer token, and answers GET only. | packages/core/audit.mjs |
| C09 | Ingest does not follow symlinks. | packages/core/audit.mjs |
| C10 | Ingest enforces event and byte caps. | packages/core/audit.mjs |
| C11 | Prompt-injection text in a log is not executed. | packages/core/audit.mjs |
| C12 | HTML output escapes hostile markup. | packages/core/audit.mjs |
| C13 | Changing a report after it is written fails verification. | packages/core/audit.mjs |
| C14 | The package declares zero runtime and zero dev dependencies. | tests/security.test.mjs |
| C15 | The benchmark cases are synthetic. | packages/core/benchmark.mjs |
| C16 | The self-audit is not a third-party certification. | packages/core/audit.mjs |
| C17 | Sigstore keyless signing is not implemented in the CLI. | packages/cli/index.mjs |
| C18 | Native activation in Cursor, Claude, Codex, Gemini, and Copilot is not tested. | packages/core/audit.mjs |
| C19 | There is no independent security review of the connectors. | SECURITY.md |
| C20 | OpenSSF Gold is not claimed. | CHANGELOG.md |
| C21 | The package has no preinstall, install, or postinstall script. | package.json |
| C22 | self-verify exits 2 when a shipped file hash changes. | tests/supply.test.mjs |
| C23 | GitHub Actions in this repository are pinned to full commit SHAs. | tests/workflows.test.mjs |
| C24 | The package requires Node.js 20 or newer. | package.json |
| C25 | The license is Apache-2.0. | LICENSE |
| C26 | Hindi, Spanish, Portuguese, Japanese, and German catalogs are drafts and need review. | packages/i18n/messages.mjs |

## Check it yourself

1. `node --permission --allow-fs-read=* --allow-fs-write=. packages/cli/offline.mjs doctor --offline-proof`
2. `node packages/cli/offline.mjs analyze --input fixtures/example-incident --out ./out`
3. `node scripts/check-pack.mjs`

The offline entry refuses serve, connect, intel update, secrets watch, and network flags. The full `incidentsutra` binary still contains those opt-in commands so existing scripts keep working.

## Verify this package

`incidentsutra self-verify` hashes `packages/`, `skills/`, `schemas/`, `policies/` and `agents/` against `integrity-manifest.json`. `OK` means those bytes match the manifest shipped in the package. `MODIFIED` exits 2. `UNKNOWN` means the manifest is missing and also exits 2.

npm provenance is attached at publish (`npm publish --provenance`). The CLI does not verify a Sigstore bundle. Sigstore keyless signing is not implemented in the CLI. Read `npm view incidentsutra dist.integrity` and `npm view incidentsutra dist.attestations` on a machine that can reach the registry.

## Live results

- [OpenSSF Scorecard workflow](https://github.com/shahvatsalofficial/IncidentSutra-AI/actions/workflows/scorecard.yml)
- [CodeQL workflow](https://github.com/shahvatsalofficial/IncidentSutra-AI/actions/workflows/codeql.yml)
- [npm package incidentsutra](https://www.npmjs.com/package/incidentsutra)

On 2026-12-16, Scorecard v5.7.0 scored commit `dd1022b` at 7.1. The job was then canceled while it waited for an interactive Sigstore device login. After pull request 31 (commit `91869e9`), the same Scorecard version scored 7.8. Pinned-Dependencies and Fuzzing scored 10. Maintained, Code-Review, CII-Best-Practices, and Contributors stayed at 0. OpenSSF Gold is not claimed. A score of 8 or higher was not shown.
