import globals from "globals";

import { baseConfig } from "./base.mjs";

/**
 * Shared flat config for Node-side packages (api, contract).
 * @param {{ tsconfigRootDir: string }} options directory of the consuming package
 */
export function nodeConfig({ tsconfigRootDir }) {
  return baseConfig({
    tsconfigRootDir,
    tsFiles: ["**/*.ts"],
    scriptFiles: ["**/*.{ts,mjs,js,cjs}"],
    jsx: false,
    globals: globals.node,
  });
}
