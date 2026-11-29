# Dependencies — only the engineer installs packages

- Agents never run `pnpm add/install <pkg>/update/remove/dlx`, `npx`, `npm install`, `yarn`, `bun`, `corepack`. `.claude/settings.json` denies `npx`, `pnpm dlx`, `pnpx`, `npm exec` outright and makes the install commands ask the engineer.
- The only install an agent may run: `pnpm install --frozen-lockfile`.
- Checks are run through the `package.json` scripts with pnpm (`pnpm --filter <package> typecheck | lint | test`, root `npm run …`) — never through `npx`.
- Never edit `pnpm-lock.yaml`, `pnpm-workspace.yaml`, or the dependency sections of a `package.json` (`dependencies`, `devDependencies`, `peerDependencies`, `optionalDependencies`, `overrides`, `pnpm`, `packageManager`, `engines`).

## Need a package?
1. Check whether Node built-ins, an existing dependency or a few lines of code solve it.
2. Subagent: return `Status: BLOCKED` with `Needed: dependency <name>` and why.
3. Main session: run the `dependency-vetting` skill, show the card to the engineer, and let the engineer install it. After the install, run `pnpm audit` and report any advisory.

## Versions are exact
Every dependency, including peer ranges, is pinned to an exact version — no `^` / `~`. A version bump is analysed first (vetting card, `pnpm audit`) and applied in every package that declares the dependency, in one change. Reason: no accidental update can pull in a vulnerable or compromised patch.

## Supply-chain policy (pnpm-workspace.yaml)
`minimumReleaseAge` 14 days · `strictDepBuilds` + explicit `allowBuilds` · `blockExoticSubdeps` · `trustPolicy: no-downgrade`. Do not work around a policy failure — report it.
