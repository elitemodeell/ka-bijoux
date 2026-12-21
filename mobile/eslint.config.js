const { defineConfig } = require("eslint/config");
const expoConfig = require("eslint-config-expo/flat");

module.exports = defineConfig([
  ...expoConfig,
  {
    ignores: ["android/**", "ios/**", "dist/**", "dist-*/**", "node_modules/**"],
  },
  {
    files: ["scripts/**/*.cjs", "*.cjs"],
    languageOptions: {
      sourceType: "commonjs",
      parserOptions: { ecmaFeatures: { globalReturn: true } },
      globals: {
        Buffer: "readonly",
        __filename: "readonly",
        module: "readonly",
        exports: "readonly",
        __dirname: "readonly",
        process: "readonly",
        require: "readonly",
      },
    },
  },
]);
