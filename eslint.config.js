import js from '@eslint/js';
import globals from 'globals';
import {extraireScript} from './scripts/extraire-script.mjs';

// Lint du script en ligne de index.html, sans le déplacer.
const scriptEnLigne = {
  processors: {
    html: {
      preprocess: (_texte, fichier) => [{text: extraireScript(fichier), filename: '0.js'}],
      postprocess: messages => messages.flat(),
    },
  },
};

export default [
  {ignores: ['dist/**', 'tests/legacy/**', 'test-results/**', 'playwright-report/**']},
  js.configs.recommended,
  {
    files: ['**/*.{js,mjs}'],
    ignores: ['src/sw.js'],
    languageOptions: {ecmaVersion: 'latest', sourceType: 'module', globals: {...globals.node}},
  },
  {files: ['tests/**/*.{js,mjs}'], languageOptions: {globals: {...globals.browser}}},
  {
    files: ['src/sw.js'],
    languageOptions: {sourceType: 'script', globals: {...globals.serviceworker}},
    rules: {'no-unused-vars': 'warn'},
  },
  {files: ['**/*.html'], plugins: {page: scriptEnLigne}, processor: 'page/html'},
  {
    files: ['**/*.html/*.js'],
    languageOptions: {sourceType: 'script', globals: {...globals.browser}},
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
      'no-restricted-imports': ['error', {patterns: ['**/ui/**', '**/state/**', '**/sync/**']}],
    },
  },
];
