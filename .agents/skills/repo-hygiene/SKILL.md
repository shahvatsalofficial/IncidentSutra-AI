---
name: repo-hygiene
description: Keep the IncidentSutra AI tree lean. Delete files that were only needed while a task ran. Use at the end of every session in this repository, and before any commit.
---

# Repo hygiene

This skill is for people and tools working **on this repository**. It is not one of the 20 incident roles. Do not put it under `skills/`. `skills list` must stay at 20.

Claude Code, Cursor, Google Antigravity, Kiro, Codex, Gemini CLI, and Copilot follow this skill. The same rule is in `AGENTS.md`.

## While you work

Create a file only when the finished product still needs it. A probe, a debug dump, a one-off script, a copied document, or a second copy of a rule is scratch.

## Before you finish

Do these in order:

1. List files you created or generated in this session.
2. Keep a file only if a later user of the product needs it: source, test, schema, fixture, the generator, or a document the generator does not rebuild.
3. Delete the rest. That includes scratch scripts, logs, screenshots, API dumps, empty directories, and a knowledge base or ClickUp export inside this repo.
4. If a page or skill is generated, edit the generator and run it. Delete any hand-written copy of the generated output.
5. Run `git status`. Every remaining path must be a product change. If you cannot name that change in `CHANGELOG.md`, delete the file.
6. Do not stage `../steering/`, secrets, tokens, or real logs.

## Public tree

The published repo stays small and readable: README with the logo, license, security, contributing, code, tests, docs, and the site. No per-tool copy of the same rule. Host files only point at `AGENTS.md`.
