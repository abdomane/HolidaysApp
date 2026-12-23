import js from '@eslint/js';
import globals from 'globals';

export default [
  {
    ignores: [
      'dist/**',
      'dist-test/**',
      'dist-essai/**',
      'tests/legacy/**',
      'test-results/**',
      'playwright-report/**',
    ],
  },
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
    rules: {'no-unused-vars': 'error'},
  },
  {
    // Plus aucun avertissement : les règles du lot L4 sont des erreurs, pour que cela le reste.
    files: ['src/**/*.js'],
    ignores: ['src/sw.js'],
    languageOptions: {globals: {...globals.browser, __VERSION__: 'readonly', __PROJET__: 'readonly'}},
    rules: {
      'no-empty': 'error',
      'no-unused-vars': 'error',
      'preserve-caught-error': 'off',
      'no-useless-assignment': 'error',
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
