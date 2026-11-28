// `npm install` at the root delegates to the pinned pnpm so that the lockfile and
// pnpm's supply-chain policies apply. pnpm runs this root postinstall itself, so it
// must return immediately when pnpm started it (recursion guard).
import { spawnSync } from "node:child_process";

const PNPM_VERSION = "11.5.3";
const REQUIRED_NODE_MAJOR = 24;

if (process.env.npm_config_user_agent?.startsWith("pnpm")) process.exit(0);

const foundNodeMajor = Number(process.versions.node.split(".")[0]);
if (foundNodeMajor < REQUIRED_NODE_MAJOR) {
  console.error(
    `DevLog requires Node ${REQUIRED_NODE_MAJOR} or later, found ${process.versions.node}. Switch Node version and run npm install again.`,
  );
  process.exit(1);
}

const npx = process.platform === "win32" ? "npx.cmd" : "npx";
const result = spawnSync(npx, ["--yes", `pnpm@${PNPM_VERSION}`, "install", "--frozen-lockfile"], {
  stdio: "inherit",
  shell: process.platform === "win32",
});
process.exit(result.status ?? 1);
