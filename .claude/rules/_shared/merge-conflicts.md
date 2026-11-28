# Merge conflicts

A conflict is not resolved when the markers are gone and `tsc` is green. Three failure modes:

| Failure mode | Caught by |
|---|---|
| Syntactic — markers left, broken types | tsc / lint |
| **Logic drift** — one side's behaviour silently dropped ("take ours" erased their feature) | nothing automatic — a parity audit |
| **Build integrity** — an import of a file the other side deleted or moved | bundler / full build, not tsc |

## Who resolves
- `pr-manager`: only trivial conflicts — non-overlapping hunks, pure formatting.
- `pnpm-lock.yaml`: never hand-merged; the engineer regenerates it with `pnpm install` (agents cannot install).
- Anything touching logic → an implementer, using the `merge-conflict-resolution` skill.

## Rules
- Merge intent, not a winner: different concerns → keep both; same concern changed differently → a real decision → ask the engineer.
- When a side deleted or replaced code the other side still changed, the incoming behaviour must survive in the new code or be consciously rejected by the engineer.
- Minimal doubt → communicate: name the file and lines, what each side did, why it is ambiguous, your recommendation.
- Done only after lint, typecheck, unit tests and a full build pass.
