# Release process

Same steps for every tool and for people. Publishing is irreversible: do it only when the owner asked for a release.

## Before you start

- On `main`, up to date, clean working tree. Prepare on `main`, then move the changes to a release branch in step 3.
- `CHANGELOG.md` has an `## Unreleased` section describing the changes. `npm run check` also fails when the claims ledger, integrity manifest, or schema lock drifts. Do not add a second release bot.
- Version follows semantic versioning (`0.x`: new feature or fix raises the last or middle number).

## 1. Prepare

```bash
npm run release:prepare -- 0.0.0
```

Replace `0.0.0` with the new version. The script sets the version in `package.json`, `.claude-plugin/plugin.json`, `CITATION.cff` and the status documents, dates the changelog section, regenerates the demo, samples, benchmark, audit and test evidence, rebuilds the website and runs `npm run check`. It does not commit, push or publish. If it fails, fix the cause and run it again.

## 2. Review

Read `git diff --stat` and the changelog entry. Update `docs/HANDOFF.md` and `../steering/handoff.md`. Do not copy the knowledge base into ClickUp. Do not commit `../steering/`.

## 3. Branch, commit and open a pull request

`main` is protected: no direct push, no force push, no deletion, for the owner too. Seventeen checks must pass before a merge, including Offline proof. No approving review is required.

```bash
git switch -c release/0.0.0
```

```bash
git add -A
```

```bash
git commit -m "chore: release v0.0.0"
```

```bash
git push -u origin release/0.0.0
```

```bash
gh pr create --base main --title "chore: release v0.0.0" --body "Release 0.0.0"
```

## 4. Wait for checks, merge, wait for CI and Pages

```bash
gh pr checks --watch
```

Merge only when the owner asked for it:

```bash
gh pr merge --rebase
```

```bash
git switch main
```

```bash
git pull --ff-only
```

```bash
gh run list --limit 8
```

Scorecard runs on `main` (`.github/workflows/scorecard.yml`). Read the score from that job's log. Do not copy a number into the docs until that log prints it. Do not mark ClickUp `14yh2xk1v3z` merged unless the printed score is at least 8. OpenSSF Gold is not claimed. The 2026-12-16 run on `dd1022b` printed 7.1 and then waited on an interactive Sigstore device login until the job was canceled. The job requests `id-token: write`. The finished run on `91869e9` (run `49849637269`) printed 7.8. Maintained, Code-Review, CII-Best-Practices, and Contributors were still 0. Do not mark the ClickUp task merged on 7.8.

CI covers Ubuntu and Windows (Node 20, 22, 24) and macOS (Node 24). macOS is not a required check, because GitHub sometimes gives it no runner: a job with zero steps and status `cancelled` can be re-run with `gh run rerun <run-id> --failed`. Do not release over a real test failure. If you release while macOS has not run, say so in the release report.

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
| Release workflow fails before publish | fix through a pull request, delete the tag locally and remotely only if nothing was published, tag again |
| A bad version is on npm | never reuse the number; publish a fixed version; `npm deprecate` the bad one with the owner's approval |
| Pages fails with `No artifacts named "github-pages"` | keep `build` and `deploy` as separate jobs in `pages.yml`; re-run |
| Local `npm publish` asks for a one-time code | use the tag workflow; do not paste codes or tokens into chat |
