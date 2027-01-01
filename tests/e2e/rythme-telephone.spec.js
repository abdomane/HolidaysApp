// Le téléphone du parent lit au même rythme que les tablettes. L'horloge est simulée : aucune attente réelle.
import {AUJOURDHUI} from '../fixtures/jeux.js';
import {connecter, enfants, ligne, serveurParent} from '../support/serveur-parent.js';
import {expect, test} from '../support/test.js';

const MINUTE = 60000;
let erreurs, etat, parties, enCours;

test.beforeEach(async ({page}) => {
  erreurs = [];
  parties = [];
  enCours = 0;
  const vers = r => r.url().includes('.supabase.co') && r.method() !== 'OPTIONS';
  page.on('pageerror', e => erreurs.push(e.message));
  page.on('request', r => {
    if (!vers(r)) return;
    enCours++;
    parties.push(new URL(r.url()).pathname.split('/').pop());
  });
  page.on('requestfinished', r => vers(r) && enCours--);
  page.on('requestfailed', r => vers(r) && enCours--);
  etat = {copies: enfants().map(k => ligne(k))};
  await serveurParent(page, etat);
  await page.setViewportSize({width: 390, height: 844});
  const midi = new Date(`${AUJOURDHUI}T12:00:00+01:00`);
  await page.clock.install({time: new Date(midi.getTime() - 1000)});
  await page.clock.pauseAt(midi);
  await page.addInitScript(() => (Math.random = () => 0)); // sans le décalage au hasard, vérifié à part
});
test.afterEach(() => expect(erreurs).toEqual([]));

async function calme(page) {
  let vu = -1;
  await expect
    .poll(async () => {
      await page.evaluate(() => document.body.offsetHeight);
      const stable = !enCours && parties.length === vu;
      vu = parties.length;
      return stable;
    })
    .toBe(true);
}
async function avancer(page, ms, pas = MINUTE) {
  for (let reste = ms; reste > 0; reste -= pas) {
    await page.clock.runFor(Math.min(pas, reste));
    await calme(page);
  }
}
async function ouvrir(page, langue) {
  await page.goto('/index.html');
  if (langue === 'ar') await page.locator('label:has([name="ob-lang"][value="ar"])').click();
  await connecter(page);
  await expect(page.locator('#sf-body .sfk')).toHaveCount(2);
  await calme(page);
  parties.length = 0;
}
/* Une lecture commence toujours par la ligne de la famille. */
const lectures = () => parties.filter(p => p === 'familles').length;
const signal = async (page, quoi) => {
  await page.evaluate(q => {
    if (q === 'online') return dispatchEvent(new Event('online'));
    Object.defineProperty(document, 'hidden', {value: q === 'cacher', configurable: true});
    document.dispatchEvent(new Event('visibilitychange'));
  }, quoi);
  await calme(page);
};
const bouton = async page => {
  await page.click('#sf-lire');
  await calme(page);
};

test('une heure ouverte sur le téléphone : quatre lectures', async ({page}) => {
  await ouvrir(page);
  await avancer(page, 61 * MINUTE);
  console.log('demandes du téléphone par heure :', parties.length, '- lectures :', lectures());
  expect(lectures()).toBe(4);
});

test('au retour dans l’application ou du réseau : une lecture, pas deux par minute', async ({page}) => {
  await ouvrir(page);
  await avancer(page, 5 * MINUTE);
  await signal(page, 'cacher');
  await signal(page, 'revenir');
  expect(lectures()).toBe(1);
  await signal(page, 'cacher');
  await signal(page, 'revenir');
  await signal(page, 'online');
  expect(lectures()).toBe(1);
  await avancer(page, MINUTE);
  await signal(page, 'online');
  expect(lectures()).toBe(2);
});

test('le bouton « Actualiser » lit tout de suite, même juste après une lecture', async ({page}) => {
  await ouvrir(page);
  await bouton(page);
  await bouton(page);
  expect(lectures()).toBe(2);
});

test('application cachée : aucune lecture pendant une heure', async ({page}) => {
  await ouvrir(page);
  await signal(page, 'cacher');
  await avancer(page, 60 * MINUTE, 5 * MINUTE);
  expect(parties).toEqual([]);
});

test('après un échec : des essais plus rapprochés, puis le rythme reprend', async ({page}) => {
  await ouvrir(page);
  etat.panne = 'reseau';
  await bouton(page);
  for (const minutes of [1, 2, 4]) {
    const avant = lectures();
    await avancer(page, minutes * MINUTE - 30000, 10000);
    expect(lectures()).toBe(avant);
    await avancer(page, 40000, 10000);
    expect(lectures()).toBe(avant + 1);
  }
  etat.panne = null;
  await signal(page, 'online'); // après un échec, le réseau qui revient n'attend pas
  await expect(page.locator('#sf-s')).toContainText('À jour');
  const avant = lectures();
  await avancer(page, 14 * MINUTE);
  expect(lectures()).toBe(avant);
  await avancer(page, 2 * MINUTE);
  expect(lectures()).toBe(avant + 1);
});

test('le parent écrit : la lecture attend, puis part peu après qu’il a fini', async ({page}) => {
  await ouvrir(page);
  await page.evaluate(() => {
    document.body.insertAdjacentHTML('beforeend', '<input id="saisie">');
    document.querySelector('#saisie').focus();
  });
  await avancer(page, 20 * MINUTE);
  expect(lectures()).toBe(0);
  await page.evaluate(() => document.querySelector('#saisie').blur());
  await avancer(page, MINUTE + 5000);
  expect(lectures()).toBe(1);
});

for (const [langue, neuf, plusTard] of [
  ['fr', 'À jour · à l’instant', 'À jour · il y a 7 minutes'],
  ['ar', 'محدَّث · الآن', 'محدَّث · قبل 7 دقائق'],
])
  test(`l’âge des données avance entre deux lectures, sans demande (${langue})`, async ({page}) => {
    await ouvrir(page, langue);
    await expect(page.locator('#sf-s')).toHaveText(neuf);
    await avancer(page, 7 * MINUTE + 15000);
    await expect(page.locator('#sf-s')).toHaveText(plusTard);
    expect(parties).toEqual([]);
  });
