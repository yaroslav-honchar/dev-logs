# Git and pull requests

## Who does what
| Action | Who |
|---|---|
| Code changes | implementers only |
| `git add / commit / push`, branches, PRs | `pr-manager` only, after the engineer reviewed the change |
| Merge a PR | the engineer only (`gh pr merge` is denied for everyone) |
| Resolve logic conflicts | implementer, with the engineer deciding anything ambiguous |

Implementers leave changes in the working tree — they never commit.

## Conventions
- Branch: `<type>/<task>` — `feat/`, `fix/`, `chore/`, `docs/`, `refactor/`, `test/`. `pr-manager` creates it after the AC are approved and before any implementation; nobody implements on `main`. Harness changes (`.claude/**`, root `CLAUDE.md`) are committed separately from task code.
- Commit: Conventional Commits — `<type>(<scope>): <imperative summary>`; scope = `web`, `api`, `contract`, `harness`, `docs`. Body only for a non-obvious reason. Match the style of recent `git log`.
- One phase → one commit after the engineer's review.
- Update a branch from its base only with `git merge`; never rebase.
- Never: `--no-verify`, force push (incl. `+refspec`), amending a pushed commit, rewriting shared history.

## PR description
Summary · what changed and why · acceptance criteria covered (IDs from `tasks/<task>.md`) · how to test · QA report link when present · known limitations. The main session drafts it, the engineer approves it, then `pr-manager` uses the approved text — same for commit messages.
