// Tests de pur calcul (tests/unit) : ni construction, ni serveur, ni navigateur. Ils passent aussi, avec tous les
// autres, dans `npm test` (playwright.config.js) : rien n'est à lancer en plus avant un commit ni en CI.
import {defineConfig} from '@playwright/test';

export default defineConfig({
  testDir: 'tests/unit',
  testMatch: '**/*.spec.js',
  fullyParallel: true,
  reporter: 'dot',
});
