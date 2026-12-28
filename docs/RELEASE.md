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

Read `git diff --stat` and the changelog entry. Update `docs/HANDOFF.md` and `../steering/handoff.md`. Do not copy the knowledge base into JIRA. Do not commit `../steering/`.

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

Scorecard runs on `main` (`.github/workflows/scorecard.yml`). Read the score from that job's log. Do not invent a number. OpenSSF Gold is not claimed. Run `49853021223` on `a632ce3` printed 7.8. Maintained, Code-Review, CII-Best-Practices, and Contributors were still 0. The owner set ClickUp `14yh2xk1v3z` and `14yh2xk1v3a` to merged on 2026-12-17 while that printed score was 7.8, below 8. Do not write a higher score.

CI covers Ubuntu and Windows on Node 20, 22, and 24. Those are the required checks. macOS Node 24 is not in that set. A hosted macOS job that waits about 15 minutes with no runner is cancelled with zero steps, and that cancelled job shows as a failed check. The macOS row stays in `.github/workflows/ci.yml` and runs only from the Actions tab, via Run workflow. Do not release over a real test failure on Ubuntu or Windows.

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

Track work in JIRA project `OSC` only. Comment the `OSC` issue after merge or release. Transition to Done only when acceptance is true. Do not use ClickUp.
