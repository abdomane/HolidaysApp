import js from '@eslint/js';
import globals from 'globals';

export default [
  {ignores: ['dist/**', 'dist-test/**', 'tests/legacy/**', 'test-results/**', 'playwright-report/**']},
  js.configs.recommended,
  {
    files: ['**/*.{js,mjs}'],
    ignores: ['src/**'],
    languageOptions: {ecmaVersion: 'latest', sourceType: 'module', globals: {...globals.node}},
  },
  {files: ['tests/**/*.{js,mjs}'], languageOptions: {globals: {...globals.browser}}},
  {
    files: ['src/sw.js'],
    languageOptions: {sourceType: 'script', globals: {...globals.serviceworker}},
    rules: {'no-unused-vars': 'warn'},
  },
  {
    // Code repris tel quel de l’ancien index.html.
    files: ['src/**/*.js'],
    ignores: ['src/sw.js'],
    languageOptions: {globals: {...globals.browser, __VERSION__: 'readonly'}},
    // Défauts connus (audit) : signalés sans bloquer, à traiter aux lots L4 et L7.
    rules: {
      'no-empty': 'warn',
      'no-unused-vars': 'warn',
      'preserve-caught-error': 'off',
      'no-useless-assignment': 'warn',
    },
  },
  {
    // Règle d'architecture : le domaine ne dépend ni du navigateur ni du réseau.
    files: ['src/core/**'],
    rules: {
      'no-restricted-globals': ['error', 'document', 'window', 'localStorage', 'fetch', 'location'],
      'no-restricted-imports': [
        'error',
        {patterns: ['**/ui/**', '**/state/**', '**/sync/**', '**/i18n/**', '**/regles/**']},
      ],
    },
  },
];
