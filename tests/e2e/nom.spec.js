// Le nom de l'application, partout où une famille le lit.
import {expect, test} from '../support/test.js';

test('le nom est « Zahrati », en français et en arabe', async ({page, request}) => {
  const manifeste = await (await request.get('/manifest.json')).json();
  expect([manifeste.name, manifeste.short_name]).toEqual(['Zahrati - Muslim Kids Routine', 'Zahrati']);
  // l'identifiant ne change pas : une tablette déjà installée reste la même application
  expect(manifeste.id).toBe('./');

  await page.goto('/index.html');
  await expect(page).toHaveTitle('Zahrati - Muslim Kids Routine');
  await expect(page.locator('meta[name="apple-mobile-web-app-title"]')).toHaveAttribute('content', 'Zahrati');
  await expect(page.locator('#sht')).toHaveText('Cet appareil est pour…');
  await page.click('[data-act="ac-enfant"]');
  await expect(page.locator('#sht')).toHaveText('Bienvenue dans Zahrati');
  await page.locator('.lsw label', {hasText: 'العربية'}).click();
  await expect(page.locator('#sht')).toHaveText('مرحبًا بكم في «زهرتي»');
  await expect(page).toHaveTitle('زهرتي - Muslim Kids Routine');
});
