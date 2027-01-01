// Combien de fois une tablette reliée parle au serveur, et quand. L'horloge est simulée : aucune attente réelle.
import {AUJOURDHUI, enfant, famille} from '../fixtures/jeux.js';
import {CLE, lire, onglet} from '../support/app.js';
import {fausseFamille} from '../support/faux-famille.js';
import {expect, test} from '../support/test.js';

const A = 'GIDTEST000k1',
  TA = 'da000000-0000-4000-8000-000000000001';
const MINUTE = 60000;
let erreurs, serveur, parties, enCours;

test.beforeEach(async ({page}) => {
  erreurs = [];
  parties = [];
  enCours = 0;
  serveur = fausseFamille({[TA]: {famille: 'f1', enfants: [A]}});
  const vers = r => r.url().includes('.supabase.co') && r.method() !== 'OPTIONS';
  page.on('pageerror', e => erreurs.push(e.message));
  page.on('request', r => {
    if (!vers(r)) return;
    enCours++;
    parties.push(`${r.method()} ${new URL(r.url()).pathname.split('/').pop()}`);
  });
  page.on('requestfinished', r => vers(r) && enCours--);
  page.on('requestfailed', r => vers(r) && enCours--);
  await page.setViewportSize({width: 390, height: 844});
  const midi = new Date(`${AUJOURDHUI}T12:00:00+01:00`);
  await page.clock.install({time: new Date(midi.getTime() - 1000)});
  await page.clock.pauseAt(midi); // le temps n'avance que quand le test le fait avancer
  await page.addInitScript(() => (Math.random = () => 0)); // sans le décalage au hasard, vérifié à part
  await serveur.relier(page, TA);
  const donnees = JSON.stringify(famille([enfant('k1', 'Enfant A')]));
  await page.addInitScript(
    ([cle, v]) => localStorage.getItem(cle) || localStorage.setItem(cle, v),
    [CLE, donnees],
  );
});
test.afterEach(() => expect(erreurs).toEqual([]));

/* Attend que tout ce qui est parti soit revenu, et que la page l'ait traité. */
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
/* Fait passer le temps par petits pas : chaque échange finit avant la suite. */
async function avancer(page, ms, pas = MINUTE) {
  for (let reste = ms; reste > 0; reste -= pas) {
    await page.clock.runFor(Math.min(pas, reste));
    await calme(page);
  }
}
async function ouvrir(page) {
  await page.goto('/index.html');
  await calme(page);
  await avancer(page, 10000, 5000);
  parties.length = 0;
}
const masquer = async (page, cachee) => {
  await page.evaluate(h => {
    Object.defineProperty(document, 'hidden', {value: h, configurable: true});
    document.dispatchEvent(new Event('visibilitychange'));
  }, cachee);
  await calme(page);
};
async function cocherHabitude(page) {
  await onglet(page, 'habitudes');
  await page.locator('#ha-body .hr').first().locator('.hk').click();
}
const demandesDeLEnfant = () => serveur.copies.at(-1)?.contenu.enfant.ba.req.length;
const nombre = quoi => parties.filter(p => p === quoi).length;

test('une heure ouverte sans rien toucher : quatre passages, douze demandes', async ({page}) => {
  await ouvrir(page);
  await avancer(page, 61 * MINUTE);
  test.info().annotations.push({type: 'demandes par heure', description: String(parties.length)});
  console.log('demandes par heure :', parties.length);
  expect([nombre('POST echanger_famille'), nombre('GET demandes'), nombre('GET reglages')]).toEqual([
    4, 4, 4,
  ]);
  expect(parties).toHaveLength(12);
});

test('la demande d’un enfant part en quelques secondes', async ({page}) => {
  await ouvrir(page);
  await cocherHabitude(page);
  await avancer(page, 6000, 1000);
  expect(demandesDeLEnfant()).toBe(1);
});

test('la réponse du parent arrive au retour dans l’application', async ({page}) => {
  await ouvrir(page);
  await cocherHabitude(page);
  await avancer(page, 6000, 1000);
  const [attente] = (await lire(page)).kids[0].ba.req;
  await masquer(page, true);
  serveur.demandes = [
    {id: 'd1', enfant_gid: A, type: 'habitude', decision: 'accepter', cible_id: attente.id},
  ];
  await avancer(page, 5 * MINUTE);
  expect((await lire(page)).kids[0].ba.got).toEqual([]);
  await masquer(page, false);
  await expect.poll(async () => (await lire(page)).kids[0].ba.got.length).toBe(1);
  expect(serveur.demandes).toEqual([]);
});

test('application cachée : plus rien pendant une heure', async ({page}) => {
  await ouvrir(page);
  await masquer(page, true);
  await avancer(page, 60 * MINUTE, 5 * MINUTE);
  expect(parties).toEqual([]);
});

test('cachée juste après une demande : elle part tout de suite, puis plus rien', async ({page}) => {
  await ouvrir(page);
  await cocherHabitude(page);
  await masquer(page, true);
  expect(demandesDeLEnfant()).toBe(1);
  parties.length = 0;
  await avancer(page, 60 * MINUTE, 5 * MINUTE);
  expect(parties).toEqual([]);
});

test('des retours rapprochés ne multiplient pas les échanges', async ({page}) => {
  await ouvrir(page);
  await avancer(page, 2 * MINUTE);
  for (let i = 0; i < 5; i++) {
    await masquer(page, true);
    await avancer(page, 5000, 5000);
    await masquer(page, false);
  }
  expect(nombre('POST echanger_famille')).toBe(1);
  expect(nombre('GET demandes')).toBe(1);
});

test('panne : des essais espacés, et la demande arrive au retour du réseau', async ({page}) => {
  await ouvrir(page);
  serveur.panne = true;
  await cocherHabitude(page);
  await avancer(page, 6000, 1000);
  await avancer(page, 30 * MINUTE);
  /* 1, 2, 4, 8 puis 15 minutes : au plus six essais par passage, au lieu d'un par minute */
  expect(nombre('POST echanger_famille')).toBeLessThanOrEqual(6);
  expect(nombre('GET demandes')).toBeLessThanOrEqual(6);
  expect(nombre('GET demandes')).toBeGreaterThanOrEqual(4);
  expect(serveur.copies.map(c => c.contenu.enfant.ba.req.length)).not.toContain(1);
  serveur.panne = false;
  await page.evaluate(() => dispatchEvent(new Event('online')));
  await calme(page);
  expect(demandesDeLEnfant()).toBe(1);
});
