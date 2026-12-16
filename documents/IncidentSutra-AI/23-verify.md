# Verify this package

> Four commands. The CLI does not call the registry.

```bash
npm view incidentsutra version
npm view incidentsutra dist.integrity
npm view incidentsutra dist.attestations
npx incidentsutra self-verify
```

`dist.integrity` is the npm tarball hash. `dist.attestations` is the npm provenance link when the release workflow published with `--provenance`. `self-verify` hashes the installed `packages/`, `skills/`, `schemas/`, `policies/` and `agents/` trees against `integrity-manifest.json` in the package.

| Status | Meaning | Exit |
|---|---|---|
| OK | Every listed file matches the manifest | 0 |
| MODIFIED | A file is missing, extra or has a different hash | 2 |
| UNKNOWN | The manifest is missing or not understood | 2 |

Tamper one file and run `self-verify` again. The status is `MODIFIED` and the exit code is 2.

`skills install` prints the SHA-256 of each `SKILL.md` it copies. If that hash is not the manifest hash, install stops.

Two `npm pack` runs in CI must produce the same tarball hash. The job sets `SOURCE_DATE_EPOCH`. The CLI does not verify a Sigstore bundle. Sigstore keyless signing is not implemented in the CLI.

These steps were run in CI on a fresh folder (`Install the packed package`), not on a separate laptop.
