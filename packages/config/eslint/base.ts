import eslint from "@eslint/js";
import globals from "globals";

/** @type {import('eslint').Linter.Config[]} */
export default [
  {
    // High-performance global ignores
    ignores: [
      "**/dist/**",
      "**/.next/**",
      "**/node_modules/**",
      "**/build/**",
      "**/coverage/**"
    ],
  },
  eslint.configs.recommended,
  {
    languageOptions: {
      globals: {
        ...globals.browser,
        ...globals.es2024,
      },
    },
    rules: {
      "no-console": ["warn", { allow: ["warn", "error"] }],
      "no-debugger": "error",
    },
  },
];
