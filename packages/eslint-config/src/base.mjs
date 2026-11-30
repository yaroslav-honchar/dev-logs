import js from "@eslint/js";
import stylistic from "@stylistic/eslint-plugin";
import { defineConfig } from "eslint/config";
import perfectionist from "eslint-plugin-perfectionist";
import tseslint from "typescript-eslint";

const IGNORES = ["dist/**", "build/**", "coverage/**", "node_modules/**"];

/**
 * Rules shared by every package: recommended sets, stylistic formatting and TypeScript rules.
 * @param {object} options
 * @param {string} options.tsconfigRootDir directory of the consuming package
 * @param {string[]} options.tsFiles globs of the TypeScript files
 * @param {string[]} options.scriptFiles globs of every linted file
 * @param {boolean} options.jsx whether JSX formatting rules apply
 * @param {object} options.globals language globals of the runtime
 * @param {string[]} [options.ignores] extra ignored globs
 */
export function baseConfig({ tsconfigRootDir, tsFiles, scriptFiles, jsx, globals, ignores = [] }) {
  return defineConfig(
    { ignores: [...IGNORES, ...ignores] },
    js.configs.recommended,
    { files: tsFiles, extends: [tseslint.configs.recommendedTypeChecked] },
    { files: scriptFiles, languageOptions: { globals } },
    {
      ...stylistic.configs.customize({
        indent: 2,
        quotes: "double",
        semi: true,
        commaDangle: "always-multiline",
        arrowParens: true,
        braceStyle: "1tbs",
        jsx,
      }),
      files: scriptFiles,
    },
    {
      files: scriptFiles,
      rules: {
        "@stylistic/max-len": [
          "error",
          { code: 120, ignoreUrls: true, ignoreStrings: true, ignoreTemplateLiterals: true },
        ],
        "@stylistic/quotes": ["error", "double", { avoidEscape: true }],
        "@stylistic/linebreak-style": ["error", "unix"],
        "@stylistic/no-trailing-spaces": "error",
        "@stylistic/eol-last": ["error", "always"],
        "@stylistic/jsx-one-expression-per-line": "off",
        "no-console": "error",
      },
    },
    {
      files: tsFiles,
      languageOptions: {
        parserOptions: { projectService: true, tsconfigRootDir },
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
