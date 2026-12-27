const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const globals = require('globals');

module.exports = defineConfig([
  ...expoConfig,
  {
    ignores: ['dist/**', 'coverage/**'],
  },
  {
    files: ['**/*.test.js'],
    languageOptions: {
      globals: globals.jest,
    },
  },
  {
    // Rules added by the SDK 57 config flag existing effect and event-handler code.
    files: ['App.js', 'src/screens/AdminScreen.js'],
    rules: { 'react-hooks/set-state-in-effect': 'off' },
  },
  {
    files: ['src/screens/GuidedPreparationScreen.js'],
    rules: { 'react-hooks/purity': 'off' },
  },
]);
