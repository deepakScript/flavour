import type { Config } from "lint-staged";

const config: Config = {
  // Target only staged TypeScript and TSX files
  "**/*.{ts,tsx}": [
    "prettier --write",
    "eslint --fix"
  ],
  // Quick styling optimization for metadata configurations
  "**/*.{json,md}": [
    "prettier --write"
  ]
};

export default config;
