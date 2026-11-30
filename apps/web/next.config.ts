import type { NextConfig } from "next";

import { ConfigValidationError } from "./src/shared/config/config.errors";
import { loadConfig } from "./src/shared/config/config.loader";

try {
  loadConfig();
} catch (error) {
  if (!(error instanceof ConfigValidationError)) throw error;
  process.stderr.write(`${error.message}\n`);
  process.exit(1);
}

const nextConfig: NextConfig = {
  agentRules: false,
  transpilePackages: ["@packages/contract"],
  turbopack: { root: `${import.meta.dirname}/../..` },
};

export default nextConfig;
