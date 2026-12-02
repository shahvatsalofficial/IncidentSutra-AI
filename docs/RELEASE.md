# Release process

Same steps for every tool and for people. Publishing is irreversible: do it only when the owner asked for a release.

## Before you start

- On `main`, up to date, clean working tree.
- `CHANGELOG.md` has an `## Unreleased` section describing the changes.
- Version follows semantic versioning (`0.x`: new feature or fix raises the last or middle number).

## 1. Prepare

```bash
npm run release:prepare -- 0.0.0
```

Replace `0.0.0` with the new version. The script sets the version in `package.json`, `.claude-plugin/plugin.json`, `CITATION.cff` and the status documents, dates the changelog section, regenerates the demo, samples, benchmark, audit and test evidence, rebuilds the website and runs `npm run check`. It does not commit, push or publish. If it fails, fix the cause and run it again.

## 2. Review

Read `git diff --stat` and the changelog entry. Update `docs/HANDOFF.md` and `../steering/handoff.md`. Do not copy the knowledge base into ClickUp. Do not commit `../steering/`.

## 3. Commit and push

```bash
git add -A
```

```bash
git commit -m "chore: release v0.0.0"
```

```bash
git push origin main
```

## 4. Wait for CI and Pages

```bash
gh run list --limit 4
```

CI covers Ubuntu and Windows (Node 20, 22, 24) and macOS (Node 24). A macOS job with zero steps and status `cancelled` means GitHub gave no runner: re-run it with `gh run rerun <run-id> --failed`. Do not release over a real test failure. If you release while macOS has not run, say so in the release report.

## 5. Tag (this publishes)

```bash
git tag -a v0.0.0 -m "IncidentSutra AI v0.0.0"
```

```bash
git push origin v0.0.0
```

The tag starts `.github/workflows/release.yml` (uses the npm bundled with Node 24, no cache), which tests and runs `npm publish --provenance` through npm Trusted Publishing (OIDC). No npm token exists in the repository; do not add one.

## 6. GitHub release

Put the changelog section in a file outside the repository, then:

```bash
gh release create v0.0.0 --title "IncidentSutra AI v0.0.0" --notes-file <notes-file>
```

## 7. Verify

```bash
npm view incidentsutra version
```

The registry can lag a few minutes. Then run the published package from an empty folder:

```bash
npx incidentsutra@0.0.0 audit
```

Expect `PASS`, or `PASS_WITH_NOTES` where the host forbids symlinks. Check the website returns your changes.

## If something goes wrong

| Problem | Action |
|---|---|
| Release workflow fails before publish | fix on `main`, delete the tag locally and remotely only if nothing was published, tag again |
| A bad version is on npm | never reuse the number; publish a fixed version; `npm deprecate` the bad one with the owner's approval |
| Pages fails with `No artifacts named "github-pages"` | keep `build` and `deploy` as separate jobs in `pages.yml`; re-run |
| Local `npm publish` asks for a one-time code | use the tag workflow; do not paste codes or tokens into chat |
