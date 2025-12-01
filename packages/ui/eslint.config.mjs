import { baseConfig } from "../../eslint.config.mjs";

export default [
  ...baseConfig,
  {
    rules: {
      // UI libraries shouldn't have console logs
      "no-console": "error",
    },
  },
];
