// Famille connectée entre deux tablettes, contre le faux serveur.
import {expect, test} from '@playwright/test';
import {enfant, famille} from '../fixtures/jeux.js';
import {demarrerFauxFirebase} from '../faux-serveur/firebase.js';
import {espaceParent, lire, onglet, ouvrir} from '../support/app.js';

let fb;
let erreurs;
const tablettes = [];

test.beforeEach(async () => {
  fb = await demarrerFauxFirebase();
  erreurs = [];
});
test.afterEach(async () => {
  for (const contexte of tablettes.splice(0)) await contexte.close();
  await fb.arreter();
  expect(erreurs.flat()).toEqual([]);
});

async function tablette(browser, nom, id) {
  const contexte = await browser.newContext();
  tablettes.push(contexte);
  const page = await contexte.newPage();
  const k = enfant(id, nom, {bonus: 10});
  erreurs.push(await ouvrir(page, famille([k]), {horlogeQuiAvance: true}));
  return page;
}

async function synchroniser(page) {
  await espaceParent(page);
  await page.click('#c-fam [data-act="fam-sync"]');
  await expect(page.locator('#toast')).toContainText('Scores à jour');
}

// A crée la famille, B la rejoint avec le code.
async function relier(browser) {
  const a = await tablette(browser, 'Enfant A', 'k1');
  const b = await tablette(browser, 'Enfant B', 'k2');
  await espaceParent(a);
  await a.fill('#fb-url', fb.url);
  await a.click('[data-act="fam-create"]');
  await expect.poll(async () => (await lire(a)).sync?.fam).toMatch(/^[A-Za-z0-9]{20,40}$/);
  const cle = (await lire(a)).sync.fam;
  await espaceParent(b);
  await b.fill('#fb-join', `${fb.url}~${cle}`);
  await b.click('[data-act="fam-join"]');
  const prenoms = () => Object.values(fb.famille(cle)?.enfants ?? {}).map(e => e.p.n);
  await expect.poll(() => prenoms().sort()).toEqual(['Enfant A', 'Enfant B']);
  await synchroniser(a);
  return {a, b, cle, prenoms};
}

const gid = async page => (await lire(page)).kids[0].gid;

test('deux tablettes reliées se voient', async ({browser}) => {
  const {a, b} = await relier(browser);
  const vus = async p => Object.values((await lire(p)).fam.enfants).map(e => e.p.n);
  await expect.poll(() => vus(a)).toContain('Enfant B');
  await expect.poll(() => vus(b)).toContain('Enfant A');
});

test('un défi créé sur une tablette arrive sur l’autre, avec le classement', async ({browser}) => {
  const {a, b, cle} = await relier(browser);
  await espaceParent(a, 'defis');
  await a.fill('#df-t', 'Duel');
  await a.click('[data-act="df-add"]');
  // Envoi automatique, sans « Synchroniser » : l'application attend exprès 4 s après un enregistrement
  // (syncSoon), puis lit et écrit la base. Les 5 s par défaut laissaient moins d'1 s pour ces échanges.
  await expect
    .poll(() => Object.values(fb.famille(cle).defis ?? {}).map(d => d.t), {timeout: 15_000})
    .toEqual(['Duel']);
  await synchroniser(b);
  await onglet(b, 'defis');
  await expect(b.locator('#df-body .dfc h2')).toContainText(['Duel']);
  await expect(b.locator('#df-body .rk')).toHaveCount(2);
});

test('un malus donné à distance retire des étoiles, puis seulement la moitié une fois rattrapé', async ({
  browser,
}) => {
  const {a, b} = await relier(browser);
  const cible = await gid(b);
  await espaceParent(a, 'defis');
  // le parent fait compter les malus en entier : le réglage part avec le malus
  await a.click('#mco label:has([value="1"])');
  await a.click(`[data-act="mk"][data-g="${cible}"]`);
  await a.click('[data-act="mal-add"] >> nth=0');
  const etoiles = async attendu => {
    await synchroniser(b);
    await onglet(b, 'aujourdhui');
    await expect(b.locator('#hstars')).toHaveText(new RegExp(`\\b${attendu}\\b`));
  };
  await synchroniser(a);
  await etoiles(8);
  await espaceParent(a, 'defis');
  await a.click('[data-act="mal-r"] >> nth=0');
  await synchroniser(a);
  await etoiles(9);
});

test('base injoignable : un message, et les données restent', async ({browser}) => {
  const {b} = await relier(browser);
  fb.etat.enPanne = true;
  await espaceParent(b);
  await b.click('#c-fam [data-act="fam-sync"]');
  await expect(b.locator('#toast')).toContainText('Pas de connexion');
  expect((await lire(b)).kids[0].bonus).toBe(10);
});

test('« Synchroniser » pendant une synchronisation attend son résultat avant d’afficher le message', async ({
  browser,
}) => {
  const {b} = await relier(browser);
  await synchroniser(b);
  const message = b.locator('#toast');
  await message.evaluate(e => (e.textContent = ''));
  // la base ne répond plus tout de suite, puis la connexion est coupée
  let couper;
  const coupure = new Promise(ok => (couper = ok));
  await b.route(`${fb.url}/**`, async route => {
    await coupure;
    await route.abort();
  });
  const bouton = b.locator('#c-fam [data-act="fam-sync"]');
  const partie = b.waitForRequest(`${fb.url}/**`);
  await bouton.click();
  await partie;
  await bouton.click();
  await b.waitForTimeout(300);
  await expect(message).toHaveText('');
  couper();
  await expect(message).toContainText('Pas de connexion');
});

test('quitter la famille retire les enfants de la tablette de la base', async ({browser}) => {
  const {b, prenoms} = await relier(browser);
  await espaceParent(b);
  await b.click('[data-act="fam-quit"]');
  await b.click('[data-act="fam-quit-ok"]');
  await expect.poll(prenoms).toEqual(['Enfant A']);
  await expect.poll(async () => (await lire(b)).sync).toBeNull();
});

test('F-06 : « Tout effacer » retire aussi les enfants de la base', async ({browser}) => {
  const {b, prenoms} = await relier(browser);
  await espaceParent(b, 'reglages');
  await b.click('[data-act="reset"]');
  await b.click('[data-act="reset-ok"]');
  await expect.poll(prenoms).toEqual(['Enfant A']);
  await expect(b.locator('#accueil')).toBeVisible();
});

test('F-06 : base injoignable, « Tout effacer » prévient avant de continuer', async ({browser}) => {
  const {b} = await relier(browser);
  fb.etat.enPanne = true;
  await espaceParent(b, 'reglages');
  await b.click('[data-act="reset"]');
  await b.click('[data-act="reset-ok"]');
  await expect(b.locator('#shc')).toContainText('resteront visibles');
  expect((await lire(b)).kids[0].s.name).toBe('Enfant B');
  await b.click('[data-act="reset-force"]');
  await expect(b.locator('#accueil')).toBeVisible();
});

test('F-09 : sans générateur sûr, aucune famille n’est créée', async ({browser}) => {
  const a = await tablette(browser, 'Enfant A', 'k1');
  await a.evaluate(() => {
    crypto.getRandomValues = () => {
      throw new Error('indisponible');
    };
  });
  await espaceParent(a);
  await a.fill('#fb-url', fb.url);
  await a.click('[data-act="fam-create"]');
  await expect(a.locator('#toast')).toContainText('clé sûre');
  expect((await lire(a)).sync).toBeNull();
});
