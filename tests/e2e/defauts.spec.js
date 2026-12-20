// Défauts connus de l'audit. Marqués « échec attendu » : le jour où le lot L1 les corrige,
// Playwright signalera que test.fail() doit être retiré.
import {expect, test} from '@playwright/test';
import {enfant, famille} from '../fixtures/jeux.js';
import {CLE, espaceParent, ouvrir} from '../support/app.js';

test('F-04 : la sauvegarde ne contient ni code parent ni clé de famille', async ({page, context}) => {
  test.fail(true, 'F-04, correctif prévu au lot L1');
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const sync = {url: 'https://exemple.firebasedatabase.app', fam: 'CleDeFamilleFabriquee000', last: 0};
  // Aucun appel réel : la base d'exemple est bloquée.
  await page.route('**/*.firebasedatabase.app/**', route => route.abort());
  await ouvrir(page, famille([enfant('k1', 'Enfant A')], {sync}));
  await espaceParent(page);
  await page.click('[data-act="bk-copy"]');
  await expect(page.locator('#toast')).toContainText('Sauvegarde copiée');
  const copie = await page.evaluate(() => navigator.clipboard.readText());
  expect(copie).not.toContain(sync.fam);
  expect(JSON.parse(copie).pin ?? '').toBe('');
  expect(await page.evaluate(cle => localStorage.getItem(cle), CLE)).toContain(sync.fam);
});
