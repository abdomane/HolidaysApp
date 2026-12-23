import {defineConfig} from '@playwright/test';

const PORT = 8765;

export default defineConfig({
  testDir: 'tests',
  testMatch: '**/*.spec.js',
  fullyParallel: true,
  // Au-delà de 2, les chargements deviennent instables sur un poste chargé. La CI a sa machine pour elle.
  workers: process.env.CI ? 4 : 2,
  timeout: 60_000,
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    // Chrome, comme sur les tablettes : présent en local et sur les machines GitHub.
    channel: 'chrome',
    locale: 'fr-FR',
    timezoneId: 'Europe/Paris',
  },
  webServer: {
    // Les tests portent sur l’application construite, celle qui sera publiée.
    // dist-test : la version de main (à l'adresse locale, elle reste sur le projet de test, voir projets.js).
    // dist-essai : la version de dev, pour version-essai.spec.js.
    command: 'node scripts/construire-tests.mjs && ' + `node scripts/serveur.mjs ${PORT} dist-test`,
    url: `http://127.0.0.1:${PORT}/index.html`,
    reuseExistingServer: false,
  },
});
