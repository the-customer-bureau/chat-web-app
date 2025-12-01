import { baseConfig } from "../eslint.config.mjs";
import reactHooksPlugin from "eslint-plugin-react-hooks";

// Agents ESLint config extending base
export default [
  ...baseConfig,
  {
    plugins: {
      "react-hooks": reactHooksPlugin,
    },
    rules: {
      "react-hooks/rules-of-hooks": "error",
      "react-hooks/exhaustive-deps": "warn",
    },
  },
];
