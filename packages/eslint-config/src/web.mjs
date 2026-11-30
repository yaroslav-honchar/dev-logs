import nextPlugin from "@next/eslint-plugin-next";
import boundaries from "eslint-plugin-boundaries";
import reactHooks from "eslint-plugin-react-hooks";
import globals from "globals";

import { baseConfig } from "./base.mjs";

const SLICED_LAYERS = ["pages", "widgets", "features", "entities"];
const LAYERS_BELOW = {
  app: ["pages", "widgets", "features", "entities", "shared"],
  pages: ["widgets", "features", "entities", "shared"],
  widgets: ["features", "entities", "shared"],
  features: ["entities", "shared"],
  entities: ["shared"],
  shared: ["shared"],
};
const SOURCE_FILES = ["src/**/*.{ts,tsx}", "app/**/*.{ts,tsx}"];
// The shared API layer, and the server-only files (`*.server.ts`) of a feature's api segment that read typed refusals.
const CONTRACT_CLIENT_FILES = ["src/shared/api/**/*.{ts,tsx}", "src/features/*/api/*.server{,.test}.ts"];

const ALL_ELEMENT_TYPES = ["routing", "app", ...SLICED_LAYERS, "shared"];

const boundaryPolicies = [
  // Upward: a layer may not import any layer that is not below it (its own layer is handled by the next policies).
  ...Object.entries(LAYERS_BELOW).map(([layer, below]) => ({
    from: { element: { type: layer } },
    disallow: {
      to: { element: { types: ALL_ELEMENT_TYPES.filter((type) => type !== layer && !below.includes(type)) } },
    },
    message: `Layer ${layer} may import only ${below.join(", ") || "nothing"}: never a layer above it`,
  })),
  // Sideways: one slice never imports another slice of its own layer (imports inside one slice are not checked here).
  ...SLICED_LAYERS.map((layer) => ({
    from: { element: { type: layer } },
    disallow: { to: { element: { type: layer } } },
    message: `A slice of ${layer} never imports another slice of ${layer}: lift the shared part to a lower layer`,
  })),
  // Deep: from outside a slice (or a shared segment) only its index.ts is importable.
  // shared/ui is a kit of independent components (shadcn convention), imported file by file.
  ...[
    { types: SLICED_LAYERS },
    { type: "shared", captured: { segment: "!ui" } },
  ].map((element) => ({
    to: { element },
    disallow: { to: { element: { fileInternalPath: ["*/**", "!(index).{ts,tsx}"] } } },
    message: "Import a slice or a shared segment only through its index.ts, not a deep path",
  })),
];

const ALIAS_IMPORT_PATTERN = {
  group: ["@/*"],
  message: "The @/ alias is allowed only in src/shared/ui (generated shadcn code); use relative imports",
};
const GENERATED_UI_FILES = ["src/shared/ui/**/*.{ts,tsx}"];

const restrictedImportPatterns = [
  {
    group: ["@packages/contract/server"],
    message: "The server side of the contract is for apps/api only",
  },
  {
    group: ["@orpc/*"],
    message: "Use the contract entry points; @orpc/* belongs to packages/contract",
  },
  {
    regex: "^cn$",
    message: "Do not import the npm package cn: use the project's cn helper (src/shared/lib)",
  },
];

/**
 * Shared flat config for the Next.js web app: base rules, Next, React Hooks, FSD boundaries, contract imports.
 * @param {{ tsconfigRootDir: string }} options directory of the consuming package
 */
export function webConfig({ tsconfigRootDir }) {
  return [
    ...baseConfig({
      tsconfigRootDir,
      tsFiles: ["**/*.{ts,tsx}"],
      scriptFiles: ["**/*.{ts,tsx,mjs,js,cjs}"],
      jsx: true,
      globals: { ...globals.node, ...globals.browser },
      ignores: [".next/**", "next-env.d.ts"],
    }),
    nextPlugin.configs["core-web-vitals"],
    reactHooks.configs.flat.recommended,
    {
      files: SOURCE_FILES,
      plugins: { boundaries },
      settings: {
        "import/resolver": { node: { extensions: [".ts", ".tsx", ".js", ".mjs"] } },
        "boundaries/elements": [
          { type: "routing", pattern: "app", partialMatch: false },
          { type: "app", pattern: "src/app", partialMatch: false },
          ...SLICED_LAYERS.map((layer) => ({
            type: layer,
            pattern: `src/${layer}/*`,
            capture: ["slice"],

            partialMatch: false,
          })),
          { type: "shared", pattern: "src/shared/*", capture: ["segment"], partialMatch: false },
        ],
      },
      rules: {
        "boundaries/dependencies": ["error", { default: "allow", policies: boundaryPolicies }],
      },
    },
    {
      // Code shape (.claude/rules/frontend/react.md): arrow functions, `type` over `interface`, blank lines.
      // The order data / state / derived / handlers is not a lint rule: no rule knows what a statement means.
      files: ["**/*.{ts,tsx}"],
      rules: {
        "@typescript-eslint/consistent-type-definitions": ["error", "type"],
        "func-style": ["error", "expression"],
        "@stylistic/padding-line-between-statements": [
          "error",
          { blankLine: "always", prev: ["const", "let"], next: "*" },
          { blankLine: "any", prev: ["const", "let"], next: ["const", "let"] },
          { blankLine: "always", prev: "*", next: ["block-like", "multiline-block-like"] },
          { blankLine: "always", prev: ["block-like", "multiline-block-like"], next: "*" },
        ],
      },
    },
    {
      files: ["**/*.{ts,tsx}"],
      rules: {
        "no-restricted-imports": [
          "error",
          {
            patterns: [
              ...restrictedImportPatterns,
              ALIAS_IMPORT_PATTERN,
              { group: ["@packages/contract/client"], message: "The contract client is for src/shared/api and feature api/*.server.ts only" },
            ],
          },
        ],
      },
    },
    {
      files: GENERATED_UI_FILES,
      rules: {
        "no-restricted-imports": [
          "error",
          { patterns: [...restrictedImportPatterns, { group: ["@packages/contract/client"], message: "The contract client is for src/shared/api and feature api/*.server.ts only" }] },
        ],
      },
    },
    {
      files: CONTRACT_CLIENT_FILES,
      rules: {
        "no-restricted-imports": ["error", { patterns: [...restrictedImportPatterns, ALIAS_IMPORT_PATTERN] }],
      },
    },
  ];
}
