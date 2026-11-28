import js from "@eslint/js";
import stylistic from "@stylistic/eslint-plugin";
import { defineConfig } from "eslint/config";
import perfectionist from "eslint-plugin-perfectionist";
import globals from "globals";
import tseslint from "typescript-eslint";

/**
 * Shared flat config for Node-side packages (api, contract).
 * @param {{ tsconfigRootDir: string }} options directory of the consuming package
 */
export function nodeConfig({ tsconfigRootDir }) {
  return defineConfig(
    { ignores: ["dist/**", "build/**", "coverage/**", "node_modules/**"] },
    js.configs.recommended,
    { files: ["**/*.ts"], extends: [tseslint.configs.recommendedTypeChecked] },
    { files: ["**/*.{ts,mjs,js,cjs}"], languageOptions: { globals: globals.node } },
    {
      ...stylistic.configs.customize({
        indent: 2,
        quotes: "double",
        semi: true,
        commaDangle: "always-multiline",
        arrowParens: true,
        braceStyle: "1tbs",
        jsx: false,
      }),
      files: ["**/*.{ts,mjs,js,cjs}"],
    },
    {
      files: ["**/*.{ts,mjs,js,cjs}"],
      rules: {
        "@stylistic/max-len": [
          "error",
          { code: 120, ignoreUrls: true, ignoreStrings: true, ignoreTemplateLiterals: true },
        ],
        "@stylistic/quotes": ["error", "double", { avoidEscape: true }],
        "@stylistic/linebreak-style": ["error", "unix"],
        "@stylistic/no-trailing-spaces": "error",
        "@stylistic/eol-last": ["error", "always"],
        "no-console": "error",
      },
    },
    {
      files: ["**/*.ts"],
      languageOptions: {
        // root-level *.config.ts files are outside the tsconfig `include`; lint them with the default project
        parserOptions: { projectService: { allowDefaultProject: ["*.config.ts"] }, tsconfigRootDir },
      },
      plugins: { perfectionist },
      rules: {
        "@typescript-eslint/no-explicit-any": "error",
        "@typescript-eslint/no-unused-vars": [
          "error",
          {
            argsIgnorePattern: "^_",
            varsIgnorePattern: "^_",
            caughtErrorsIgnorePattern: "^_",
            ignoreRestSiblings: true,
          },
        ],
        "@typescript-eslint/consistent-type-imports": [
          "error",
          { prefer: "type-imports", fixStyle: "inline-type-imports" },
        ],
        "perfectionist/sort-imports": [
          "error",
          { type: "natural", order: "asc", ignoreCase: true, newlinesBetween: 1 },
        ],
      },
    },
  );
}
