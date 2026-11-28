---
name: pr-workflow
description: Commit reviewed changes, push a branch and create or update a GitHub pull request with an approved description, then report CI and conflicts. For pr-manager after the engineer approved the change. Never merges.
allowed-tools: Read, Grep, Glob, Bash, Write
---

# pr-workflow

Rules: `.claude/rules/_shared/git-pr.md`. Preconditions: the engineer reviewed the change. The main session drafted the commit message (and the PR body, for a PR), got the engineer's approval and saved them to `.work/<task>/commit-msg.txt` / `.work/<task>/pr-body.md`; the brief points to these files. `commit-msg.txt` is the complete message, attribution trailer included. Missing or unapproved text → `Status: BLOCKED` — `pr-manager` cannot ask the engineer itself.

## Create the task branch (before implementation)
Brief: the task id and the branch type. On `main`: `git switch -c <type>/<task>` — uncommitted files (e.g. the new task file) carry over. Do not pull, stash or reset. The branch already exists, you are not on `main`, or `main` is behind `origin/main` → report and stop.

## Commit
1. `git status --short` and `git diff --stat` — the changes match the brief's file list. Anything extra (`.work/`, `.local/`, `.env*`, `*.db`, build output, unrelated files) → stop and report.
2. Branch: you must be on the task branch from the brief (created before implementation). On `main` or another branch → `Status: BLOCKED`; never commit task changes to `main`.
3. `git add <exact files>` — never `git add -A` / `.`.
4. `git diff --staged` once more, then `git commit -F .work/<task>/commit-msg.txt`.
5. Hooks fail → report the output. Never `--no-verify`.

## Push and PR
1. `git push -u origin <branch>` (never force).
2. `gh pr create --title "<approved title>" --body-file .work/<task>/pr-body.md`, or `gh pr edit --body-file …` — only with the approved file from the brief. The body format is in `git-pr.md`.

## CI — check once, do not wait
Run `gh pr checks <n>` once. Pending → report "pending" and stop; the main session briefs you again later. Failure → report the job, the failing step and the relevant log lines (`gh run view <id> --log-failed`). Do not fix code.

## Conflicts with the base branch
Update only with `git fetch origin && git merge origin/main` — never rebase. Conflicts → `merge-conflict-resolution`. After any resolution, stop with its report: the merge commit is made only when a new brief says the engineer approved the resolution.

Merging the PR is the engineer's — `gh pr merge` is denied.
