// `npm install` at the root delegates to pnpm so that the lockfile and pnpm's
// supply-chain policies apply. pnpm runs this root postinstall itself, so it must
// return immediately when pnpm started it (recursion guard).
import { spawnSync } from "node:child_process";

const REQUIRED_NODE_MAJOR = 24;

if (process.env.npm_config_user_agent?.startsWith("pnpm")) process.exit(0);

const foundNodeMajor = Number(process.versions.node.split(".")[0]);
if (foundNodeMajor < REQUIRED_NODE_MAJOR) {
  console.error(
    `DevLog requires Node ${REQUIRED_NODE_MAJOR} or later, found ${process.versions.node}. Switch Node version and run npm install again.`,
  );
  process.exit(1);
}

// One command string through the shell: on Windows pnpm is a .cmd shim that cannot be
// spawned directly, and a string avoids the DEP0190 warning that an args array triggers.
const isPnpmInstalled = spawnSync("pnpm --version", { stdio: "ignore", shell: true }).status === 0;
if (!isPnpmInstalled) {
  console.error("DevLog is a pnpm workspace: install pnpm 11 (npm i -g pnpm@11) and run npm install again.");
  process.exit(1);
}

const install = spawnSync("pnpm install --frozen-lockfile", { stdio: "inherit", shell: true });
process.exit(install.status ?? 1);
