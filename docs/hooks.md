# Commit hooks

The hook reads the files in the commit. It does not use the network. A normal run stays under 3 seconds.

## pre-commit

```yaml
- repo: https://github.com/shahvatsalofficial/IncidentSutra-AI
  rev: v0.6.7
  hooks:
    - id: incidentsutra-publish-check
```

## lefthook

```yaml
pre-commit:
  commands:
    incidentsutra:
      run: node scripts/pre-commit-publish-check.mjs {staged_files}
```

## husky

Husky is not a dependency of this package. If you already use it:

```sh
node scripts/pre-commit-publish-check.mjs
```

Put that line in `.husky/pre-commit`. Do not add Husky to this repository to run the hook.
