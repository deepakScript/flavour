import globals from "globals";
import tsConfig from "./typescript.js";

/** @type {import('eslint').Linter.Config[]} */
export default [
  ...tsConfig,
  {
    files: ["**/*.ts"],
    languageOptions: {
      globals: {
        ...globals.node,
      },
    },
    rules: {
      "no-process-exit": "warn",
    },
  },
];
