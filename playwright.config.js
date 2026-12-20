import {defineConfig} from '@playwright/test';

const PORT = 8765;

export default defineConfig({
  testDir: 'tests',
  testMatch: '**/*.spec.js',
  fullyParallel: true,
  // Au-delà, les chargements deviennent instables sur un poste chargé.
  workers: 2,
  timeout: 60_000,
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    // En local on réutilise Chrome ; la CI installe Chromium.
    channel: process.env.CI ? undefined : 'chrome',
    locale: 'fr-FR',
    timezoneId: 'Europe/Paris',
  },
  webServer: {
    // Les tests portent sur l’application construite, celle qui sera publiée.
    command: `npx vite build --mode test --outDir dist-test && node scripts/serveur.mjs ${PORT} dist-test`,
    url: `http://127.0.0.1:${PORT}/index.html`,
    reuseExistingServer: false,
  },
});
