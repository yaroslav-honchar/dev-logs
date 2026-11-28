---
name: dependency-vetting
description: Prepare a vetting card for a proposed npm package so the engineer can decide whether to install it — purpose, alternatives, age, maintainers, license, install scripts, size; pnpm audit after install. Use whenever a task needs a new dependency (including a shadcn/ui component that pulls in an npm package) or a subagent returns BLOCKED with "Needed: dependency". The engineer installs; agents never do.
allowed-tools: Read, Grep, Glob, Bash, WebFetch
---

# dependency-vetting

Only the engineer installs packages. This skill prepares the data for that decision — it never installs anything.

## Steps
1. **Need.** What problem, which AC. Can Node built-ins, an existing dependency or ~30 lines of our code solve it? If yes, recommend that instead.
2. **Candidate(s).** At most 2–3 alternatives.
3. **Registry facts** (read-only commands, no install):
   ```bash
   pnpm view <pkg>@<version> version license maintainers repository.url dist.unpackedSize scripts dependencies --json
   pnpm view <pkg> time --json        # release date of each version: read time["<version>"]
   ```
   - Version age: `time["<version>"]` — the release date of that exact version (not `time.modified`). Younger than 14 days (`minimumReleaseAge`) → pick the newest version that is older.
   - `scripts.preinstall/install/postinstall` present → it will need an `allowBuilds` entry: call it out.
   - Number of direct dependencies; unpacked size.
4. **Health.** Repository activity, maintainers count, weekly downloads (`https://api.npmjs.org/downloads/point/last-week/<pkg>`), provenance if shown.

## Card (show to the engineer)
```
Package: <name>@<version>  (workspace: <@devlog/api | @devlog/web | @packages/contract | root>, dep | devDep)
Why: <problem + AC>          Alternatives considered: <…>
Version age: <days>          License: <…>
Install scripts: <none | list>
allowBuilds line: <none | `'<name>': true` — the engineer adds it to pnpm-workspace.yaml, otherwise the install fails (strictDepBuilds)>
Direct deps: <n>             Unpacked size: <…>
Maintainers / activity / downloads: <…>
Recommendation: install | install <older version> | do not install — <reason>
Command for the engineer: pnpm --filter <@devlog/api | @devlog/web | @packages/contract> add [-D] <name>@<version>   (root: pnpm -w add …)
```

## After the engineer installs it
Run `pnpm audit`. Any advisory for the new package or its dependencies → show IDs and severity to the engineer with options (another version, another package, accept). Do not fix it yourself.
