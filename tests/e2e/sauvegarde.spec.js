// Exporter sans secrets, restaurer sans rien perdre.
import {expect, test} from '@playwright/test';
import {defi, enfant, famille, malus} from '../fixtures/jeux.js';
import {CLE, espaceParent, lire, ouvrir, rubrique} from '../support/app.js';

const AVANT = 'mesVacances.avantRestauration';
const AILLEURS = 'GIDAILLEURS1';

function jeu(plus = {}) {
  const k = enfant('k1', 'Enfant A', {bonus: 10});
  return famille([k], {
    fam: {
      malus: {
        [k.gid]: {mal0000001: malus('mal0000001', 3)},
        [AILLEURS]: {mal0000002: malus('mal0000002', 2)},
      },
      defis: {defitest01: defi('defitest01', 'c', [k.gid, AILLEURS])},
      enfants: {[AILLEURS]: {p: {n: 'PrenomAilleurs', g: 'm', th: 'ocean'}, j: {}, u: 1}},
    },
    ...plus,
  });
}

const connectee = () => ({
  url: 'https://exemple.firebasedatabase.app',
  fam: 'CleDeFamilleFabriquee000',
  last: 0,
});

async function preparer(page, context, donnees) {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  // Aucun appel réel : la base d'exemple est bloquée.
  await page.route('**/*.firebasedatabase.app/**', route => route.abort());
  await ouvrir(page, donnees);
  await espaceParent(page, 'reglages');
}

async function copier(page) {
  await page.click('[data-act="bk-copy"]');
  await expect(page.locator('#toast')).toContainText('Sauvegarde copiée');
  return page.evaluate(() => navigator.clipboard.readText());
}

async function restaurer(page, texte) {
  await page.fill('#bk-in', texte);
  await page.click('[data-act="bk-load"]');
  await page.click('[data-act="bk-load-ok"]');
  await expect(page.locator('#toast')).toContainText('Sauvegarde restaurée');
}

test('F-04 : la sauvegarde garde les malus mais aucun secret', async ({page, context}) => {
  const sync = connectee();
  await preparer(page, context, jeu({sync}));
  const texte = await copier(page);
  const copie = JSON.parse(texte);
  expect(texte).not.toContain(sync.fam);
  expect(texte).not.toContain(sync.url);
  expect(texte).not.toContain('PrenomAilleurs');
  expect(copie.pin).toBe('');
  expect(copie.sync).toBeNull();
  expect(copie.kids[0].gid).toBe('GIDTEST000k1');
  expect(Object.keys(copie.fam.malus)).toEqual(['GIDTEST000k1']);
  expect(Object.keys(copie.fam.defis)).toEqual(['defitest01']);
});

test('F-04 : la restauration garde le code et la famille de la tablette', async ({page, context}) => {
  const sync = connectee();
  await preparer(page, context, jeu({sync}));
  // Une ancienne sauvegarde, qui contient encore un autre code et une autre clé.
  const ancienne = jeu({pin: '9999', sync: {...sync, fam: 'AutreCleDeFamille0000000'}});
  ancienne.kids[0].bonus = 3;
  await restaurer(page, JSON.stringify(ancienne));
  await expect.poll(async () => (await lire(page)).kids[0].bonus).toBe(3);
  const apres = await lire(page);
  expect(apres.pin).toBe('1234');
  expect(apres.sync.fam).toBe(sync.fam);
  expect(Object.keys(apres.fam.malus.GIDTEST000k1)).toEqual(['mal0000001']);
});

test('F-03 : la restauration demande confirmation et s’annule', async ({page, context}) => {
  await preparer(page, context, jeu());
  const texte = await copier(page);
  await rubrique(page, 'recompenses');
  await page.click('[data-act="bonus"][data-v="1"]');
  await expect.poll(async () => (await lire(page)).kids[0].bonus).toBe(11);
  await rubrique(page, 'reglages');
  await page.fill('#bk-in', texte);
  await page.click('[data-act="bk-load"]');
  await page.click('#shc [data-act="close"] >> nth=0');
  expect((await lire(page)).kids[0].bonus).toBe(11);
  await restaurer(page, texte);
  await expect.poll(async () => (await lire(page)).kids[0].bonus).toBe(10);
  await page.click('[data-act="bk-undo"]');
  await page.click('[data-act="bk-undo-ok"]');
  await expect.poll(async () => (await lire(page)).kids[0].bonus).toBe(11);
  await expect(page.locator('[data-act="bk-undo"]')).toHaveCount(0);
});

test('F-03 : sans copie préalable possible, rien n’est remplacé', async ({page, context}) => {
  await preparer(page, context, jeu());
  const autre = jeu();
  autre.kids[0].bonus = 3;
  await page.evaluate(cle => {
    const ecrire = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) {
      if (k === cle) throw new DOMException('plein', 'QuotaExceededError');
      return ecrire.call(this, k, v);
    };
  }, AVANT);
  await page.fill('#bk-in', JSON.stringify(autre));
  await page.click('[data-act="bk-load"]');
  await page.click('[data-act="bk-load-ok"]');
  await expect(page.locator('#toast')).toContainText('annulée');
  expect((await lire(page)).kids[0].bonus).toBe(10);
});

test('« Tout effacer » supprime aussi les copies mises de côté', async ({page, context}) => {
  await preparer(page, context, jeu());
  await restaurer(page, await copier(page));
  await page.evaluate(() => localStorage.setItem('mesVacances.illisible.1', 'abc'));
  await espaceParent(page, 'reglages');
  await page.click('[data-act="reset"]');
  await page.click('[data-act="reset-ok"]');
  await expect(page.locator('#accueil')).toBeVisible();
  const cles = await page.evaluate(() => Object.keys(localStorage));
  expect(cles.filter(c => c !== CLE && c.startsWith('mesVacances'))).toEqual([]);
});
