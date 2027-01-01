// Défis et malus partagés entre deux tablettes reliées, contre un serveur simulé.
import {defi, enfant, famille, malus} from '../fixtures/jeux.js';
import {espaceParent, lire, onglet, ouvrir} from '../support/app.js';
import {fausseFamille} from '../support/faux-famille.js';
import {expect, surveiller, test} from '../support/test.js';

const A = 'GIDTEST000k1',
  B = 'GIDTEST000k2',
  TA = 'da000000-0000-4000-8000-000000000001',
  TB = 'db000000-0000-4000-8000-000000000002';
let erreurs;
const contextes = [];

test.beforeEach(() => (erreurs = []));
test.afterEach(async () => {
  for (const contexte of contextes.splice(0)) await contexte.close();
  expect(erreurs.flat()).toEqual([]);
});

async function tablette(browser, serveur, appareil, id, nom, plus) {
  const contexte = await browser.newContext();
  await surveiller(contexte);
  contextes.push(contexte);
  const page = await contexte.newPage();
  await serveur.relier(page, appareil);
  erreurs.push(await ouvrir(page, famille([enfant(id, nom, {bonus: 10})], plus), {horlogeQuiAvance: true}));
  return page;
}
async function synchroniser(page) {
  await espaceParent(page);
  // le message de la synchronisation précédente reste dans la page : sans l'effacer, on n'attendrait pas celle-ci
  await page.locator('#toast').evaluate(e => (e.textContent = ''));
  await page.click('#c-fam [data-act="fam-sync"]');
  await expect(page.locator('#toast')).toContainText('Scores à jour');
}
/* Deux tablettes, de la même famille ou de deux familles qui se partagent leurs enfants. */
async function relier(browser, {deuxFamilles = false, plus} = {}) {
  const serveur = fausseFamille({
    [TA]: {famille: 'f1', enfants: [A]},
    [TB]: {famille: deuxFamilles ? 'f2' : 'f1', enfants: [B]},
  });
  if (deuxFamilles) serveur.partages = new Set([A, B]);
  const a = await tablette(browser, serveur, TA, 'k1', 'Enfant A', plus);
  const b = await tablette(browser, serveur, TB, 'k2', 'Enfant B', plus);
  await expect.poll(() => Object.keys(serveur.base.enfants).sort()).toEqual([A, B]);
  await synchroniser(a);
  return {a, b, serveur};
}
/* Un défi créé sur le téléphone du parent : il est déjà en ligne quand les tablettes le lisent. */
const lancer = (serveur, plus) =>
  (serveur.base.defis.defitest01 = {
    famille: 'f1',
    contenu: defi('defitest01', 'c', [A, B], {u: Date.now(), ...plus}),
  });
const vus = async p => Object.values((await lire(p)).fam.enfants).map(e => e.p.n);

test('deux tablettes reliées se voient ; seuls prénom, thème et scores partent', async ({browser}) => {
  const {a, b, serveur} = await relier(browser);
  await expect.poll(() => vus(a)).toEqual(['Enfant B']);
  await synchroniser(b);
  await expect.poll(() => vus(b)).toEqual(['Enfant A']);
  const {contenu} = serveur.base.enfants[A];
  expect(Object.keys(contenu).sort()).toEqual(['j', 'p']);
  expect(contenu.p).toEqual({n: 'Enfant A', g: 'f', th: 'rasp'});
});

test('un défi créé sur le téléphone arrive sur les tablettes, qui ne le modifient pas', async ({browser}) => {
  const {a, b, serveur} = await relier(browser);
  lancer(serveur, {t: 'Duel'});
  await synchroniser(a);
  await espaceParent(a, 'defis');
  await expect(a.locator('#c-defis')).toContainText('sur le téléphone des parents');
  await expect(a.locator('#c-defis .dfrow')).toHaveCount(1);
  await expect(a.locator('#c-defis button')).toHaveCount(0);
  await synchroniser(b);
  await onglet(b, 'defis');
  await expect(b.locator('#df-body .dfc h2')).toContainText(['Duel']);
  await expect(b.locator('#df-body .rk')).toHaveCount(2);
});

test('un défi sur une mission n’envoie que cette mission, et compte ses histoires', async ({browser}) => {
  const {a, b, serveur} = await relier(browser);
  lancer(serveur, {t: '', m: 'l'});
  await synchroniser(a);
  await synchroniser(b);
  // l'envoi suivant part 4 s après l'arrivée du défi
  await expect
    .poll(() => Object.keys(serveur.base.enfants[B].contenu.m || {}), {timeout: 15000})
    .toEqual(['l']);
  await onglet(b, 'defis');
  await expect(b.locator('#df-body .dfc h2')).toHaveText('Défi : Histoires en arabe');
  await expect(b.locator('#df-body .rk .rp').first()).toContainText('histoire');
});

test('un enfant sans la mission choisie bloque la création du défi', async ({page}) => {
  const sans = enfant('k2', 'Enfant B', {reglages: {tasks: ['h', 'j']}});
  await ouvrir(page, famille([enfant('k1', 'Enfant A'), sans]));
  await espaceParent(page, 'defis');
  await page.selectOption('#df-m', 'a');
  await page.click('[data-act="df-add"]');
  await expect(page.locator('#toast')).toContainText('programme de Enfant B');
  expect((await lire(page)).fam.defis).toEqual({});
});

test('un malus donné sur l’autre tablette de la famille arrive, puis son rattrapage', async ({browser}) => {
  const {a, b} = await relier(browser, {plus: {mco: {c: 1, u: 1}}});
  await espaceParent(a, 'defis');
  await a.click(`[data-act="mk"][data-g="${B}"]`);
  await a.click('[data-act="mal-add"] >> nth=0');
  const etoiles = async attendu => {
    await synchroniser(a);
    await synchroniser(b);
    await onglet(b, 'aujourdhui');
    await expect(b.locator('#hstars')).toHaveText(new RegExp(`\\b${attendu}\\b`));
  };
  await etoiles(8);
  await espaceParent(a, 'defis');
  await a.click('[data-act="mal-r"] >> nth=0');
  await etoiles(9);
});

test('grande famille : défi en commun, mais ni malus ni modification chez les autres', async ({browser}) => {
  const {a, b, serveur} = await relier(browser, {deuxFamilles: true});
  await espaceParent(a, 'defis');
  await expect(a.locator('#c-malus [data-act="mk"]')).toHaveCount(0);
  lancer(serveur, {t: 'Cousins'});
  await synchroniser(a);
  await synchroniser(b);
  await expect(b.locator('#c-fam')).toContainText('Autres familles');
  await espaceParent(b, 'defis');
  const ligne = b.locator('#c-defis .dfrow');
  await expect(ligne).toContainText('Créé par une autre famille');
  await expect(ligne.locator('button')).toHaveCount(0);
  // l'autre famille ne partage plus : son enfant et son défi disparaissent
  serveur.partages.clear();
  await synchroniser(b);
  // « Scores à jour » peut être celui de l'échange d'avant : on attend l'état final
  const recus = async () => {
    const {fam} = await lire(b);
    return [fam.enfants, fam.defis];
  };
  await expect.poll(recus, {timeout: 15_000}).toEqual([{}, {}]);
});

test('un enfant que le parent n’a pas relié reste sur la tablette, avec ses malus et ses défis', async ({
  page,
}) => {
  const serveur = fausseFamille({a: {famille: 'f1', enfants: [A]}});
  await serveur.relier(page, 'a');
  const fam = {
    malus: {[A]: {mal0000001: malus('mal0000001', 3)}, [B]: {mal0000002: malus('mal0000002', 5)}},
    defis: {defiprive01: defi('defiprive01', 'c', [B]), defiouvert1: defi('defiouvert1', 'c', [A, B])},
  };
  const kids = [enfant('k1', 'Enfant A'), enfant('k2', 'Enfant B')];
  erreurs.push(await ouvrir(page, famille(kids, {fam}), {horlogeQuiAvance: true}));
  await expect.poll(() => Object.keys(serveur.base.defis)).toEqual(['defiouvert1']);
  expect(Object.keys(serveur.base.enfants)).toEqual([A]);
  expect(Object.keys(serveur.base.malus.f1)).toEqual([A]);
  expect(JSON.stringify(serveur.envois)).not.toContain('Enfant B');
  expect(Object.keys((await lire(page)).fam.malus)).toEqual([A, B]);
  // le défi resté sur la tablette n'est pas sur le téléphone : il se supprime ici
  await espaceParent(page, 'defis');
  await expect(page.locator('[data-act="df-del"]')).toHaveCount(1);
  await expect(page.locator('[data-act="df-del"]')).toHaveAttribute('data-id', 'defiprive01');
});

test('après un rechargement sans connexion, la famille et les défis sont toujours là', async ({browser}) => {
  const {b, serveur} = await relier(browser);
  await synchroniser(b);
  expect((await lire(b)).fam.ap).toBe(TB);
  serveur.panne = true;
  await b.reload();
  await espaceParent(b);
  await expect(b.locator('#c-fam')).toContainText('Pas de connexion');
  await expect(b.locator('#c-fam')).toContainText('Enfant A');
  expect((await lire(b)).fam.ap).toBe(TB);
});

test('sans connexion : un message, et les données restent', async ({browser}) => {
  const {b, serveur} = await relier(browser);
  serveur.panne = true;
  await espaceParent(b);
  await b.click('#c-fam [data-act="fam-sync"]');
  await expect(b.locator('#toast')).toContainText('Pas de connexion');
  expect((await lire(b)).kids[0].bonus).toBe(10);
});

test('délier la tablette enlève ce qui vient des autres, et garde les siens', async ({browser}) => {
  const fam = {malus: {[B]: {mal0000001: malus('mal0000001', 3)}}};
  const {b} = await relier(browser, {plus: {fam}});
  await synchroniser(b);
  await b.click('[data-act="rl-quit"]');
  await b.click('[data-act="rl-quit-ok"]');
  await expect(b.locator('#c-fam [data-act="fam-sync"]')).toHaveCount(0);
  const apres = (await lire(b)).fam;
  expect(apres.enfants).toEqual({});
  expect(Object.keys(apres.malus)).toEqual([B]);
  expect(apres.dirty).toEqual({[`malus/${B}/mal0000001`]: 1});
});

test('F-06 : « Tout effacer » retire aussi les enfants des défis en ligne', async ({browser}) => {
  const {b, serveur} = await relier(browser);
  await espaceParent(b, 'reglages');
  await b.click('[data-act="reset"]');
  await b.click('[data-act="reset-ok"]');
  await expect(b.locator('#accueil')).toBeVisible();
  expect(Object.keys(serveur.base.enfants)).toEqual([A]);
});

test('F-06 : sans connexion, « Tout effacer » prévient avant de continuer', async ({browser}) => {
  const {b, serveur} = await relier(browser);
  serveur.panne = true;
  await espaceParent(b, 'reglages');
  await b.click('[data-act="reset"]');
  await b.click('[data-act="reset-ok"]');
  await expect(b.locator('#shc')).toContainText('resteront visibles');
  expect((await lire(b)).kids[0].s.name).toBe('Enfant B');
  await b.click('[data-act="reset-force"]');
  await expect(b.locator('#accueil')).toBeVisible();
});

/* Ce qu'un échange apporte à l'écran : src/ui/rafraichir.js, branché par src/main.js. */
async function saisir(page, texte) {
  await page.click('[data-act="e-p"][data-n="1"]');
  await page.locator('#e-b').fill(texte);
}

test('un échange pendant une saisie annonce le malus, mais ne redessine qu’après', async ({browser}) => {
  const {b, serveur} = await relier(browser, {plus: {mco: {c: 1, u: 1}}});
  await onglet(b, 'aujourdhui');
  await expect(b.locator('#hstars')).toHaveText(/\b10\b/);
  serveur.base.malus.f1 = {[B]: {mal0000001: malus('mal0000001', 3, 0)}};
  serveur.base.malus.f1[B].mal0000001.at = serveur.base.malus.f1[B].mal0000001.u = Date.now();
  await saisir(b, 'Cahier'); // l'enregistrement lance un échange quelques secondes plus tard
  await expect(b.locator('#toast')).toContainText('Nouveau malus', {timeout: 15_000});
  await expect(b.locator('#e-b')).toBeFocused();
  /* la saisie a ajouté une étoile ; les 3 du malus ne sont pas encore retirées à l'écran */
  await expect(b.locator('#hstars')).toHaveText(/\b11\b/);
  await b.locator('#e-b').blur();
  await expect(b.locator('#hstars')).toHaveText(/\b8\b/);
});

test('un défi gagné arrivé par un échange est fêté', async ({browser}) => {
  const {b, serveur} = await relier(browser);
  await onglet(b, 'aujourdhui');
  lancer(serveur, {t: 'Duel', fin: {at: 2, ok: true, w: [B]}});
  await saisir(b, 'Cahier');
  await expect(b.locator('#sheet')).toContainText('Tu as gagné', {timeout: 15_000});
});
