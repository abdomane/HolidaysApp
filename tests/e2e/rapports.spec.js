// Les rapports d'erreurs techniques, sur l'application construite, à ses vraies adresses : ce qui part vers une fausse
// base, et le moyen de s'y opposer. Les données, prénoms et codes sont inventés.
import {pourCePoste} from '../../scripts/entetes.mjs';
import {AUJOURDHUI, enfant, famille} from '../fixtures/jeux.js';
import {changerLangue, espaceParent, onglet, rubrique} from '../support/app.js';
import {fichierPublie} from '../support/publie.js';
import {connecter, enfants, ligne, ouvrirCompte, serveurParent} from '../support/serveur-parent.js';
import {expect, test} from '../support/test.js';

const ESSAI = 'https://dev.exemple.pages.dev/';
const ENTETES = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': '*',
  'access-control-allow-methods': '*',
};
const MESSAGE = 'Yasmine n’a pas récité Al-Mulk (الملك), code ABCDEFGH2345';
const SECRETS = /yasmine|mulk|ABCDEFGH|الملك|%D8|recovery/i;
const DONNEES = {...famille([enfant('k1', 'Yasmine')]), pin: '1234'};
const BORD = '#p-rap .rapl';

/* Les en-têtes que chaque adresse envoie vraiment : GitHub Pages n'en a aucun, et ce poste parle à la base de test. */
const entetesDe = (adresse, entetes) =>
  adresse.includes('github.io') ? {} : adresse.includes('127.0.0.1') ? pourCePoste(entetes) : entetes;

/* Sert une construction à son adresse. recues : les demandes vers Supabase ; statut : la réponse aux rapports. */
async function visiter(page, {adresse = ESSAI, construction = 'dist-essai', donnees, avant, telephone} = {}) {
  const base = {recues: [], statut: 204};
  await page.route(`${adresse}**`, async route => {
    const chemin = new URL(route.request().url()).pathname.slice(new URL(adresse).pathname.length);
    const f = await fichierPublie(construction, `/${chemin}`).catch(() => null);
    await route.fulfill(f ? {...f, headers: entetesDe(adresse, f.headers)} : {status: 404, body: ''});
  });
  if (telephone) await serveurParent(page, telephone);
  else
    await page.route('https://*.supabase.co/**', r => r.fulfill({status: 400, headers: ENTETES, json: {}}));
  await page.route('https://*.supabase.co/rest/v1/rpc/signaler_erreur', async route => {
    const q = route.request();
    if (q.method() === 'OPTIONS') return route.fulfill({status: 204, headers: ENTETES});
    base.recues.push({url: q.url(), corps: q.postData(), entetes: await q.allHeaders()});
    return base.statut ? route.fulfill({status: base.statut, headers: ENTETES}) : route.abort();
  });
  await page.setViewportSize({width: 390, height: 844});
  await page.clock.setFixedTime(new Date(`${AUJOURDHUI}T12:00:00+01:00`));
  if (donnees)
    await page.addInitScript(d => {
      if (!localStorage.getItem('mesVacances.v2')) localStorage.setItem('mesVacances.v2', d);
    }, JSON.stringify(donnees));
  if (avant) await page.addInitScript(avant, MESSAGE);
  await page.goto(adresse);
  return base;
}
/* Le navigateur refuse un geste que notre code demande à chaque changement d'écran : une vraie erreur, chez nous. */
const casser = message => {
  window.scrollTo = () => {
    throw new TypeError(message);
  };
};
const ouvrirCasse = async (page, vue) => {
  await page.evaluate(casser, MESSAGE);
  await page.click(`.tabs [data-v="${vue}"]`);
};
const sansDebordement = page => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
const unPeu = page => page.evaluate(() => new Promise(r => setTimeout(r, 400)));

test.use({serviceWorkers: 'block'});

test('ce qui part : quatre champs, aucun mot du message, de l’adresse ni des données', async ({page}) => {
  const base = await visiter(page, {donnees: DONNEES});
  await page.evaluate(() =>
    history.replaceState(null, '', '#type=recovery&token_hash=ABCDEFGH2345&access_token=ABCDEFGH2345'),
  );
  await ouvrirCasse(page, 'habitudes');
  await expect.poll(() => base.recues.length).toBe(1);
  const [{url, corps, entetes}] = base.recues;
  expect(url).toBe('https://blsocgfhkxlgkjtrpirz.supabase.co/rest/v1/rpc/signaler_erreur');
  expect(JSON.parse(corps)).toEqual({
    p_version: expect.stringMatching(/^[0-9a-f]{7}$/),
    p_ecran: 'habitudes',
    p_type: 'TypeError',
    p_endroit: expect.stringMatching(/^\d{1,5}:\d{1,7}$/),
  });
  expect(JSON.stringify([url, corps, entetes])).not.toMatch(SECRETS);
  expect([entetes.referer, entetes.authorization, entetes.cookie]).toEqual([ESSAI, undefined, undefined]);
  expect(await page.evaluate(() => localStorage.getItem('zahrati.erreurs'))).not.toMatch(SECRETS);
  // une promesse refusée avec les données de l'enfant : un rapport sans elles
  await page.evaluate(m => void Promise.reject(m), MESSAGE);
  await expect.poll(() => base.recues.length).toBe(2);
  expect(JSON.parse(base.recues[1].corps)).toMatchObject({p_type: 'autre', p_endroit: 'inconnu'});
  expect(base.recues[1].corps).not.toMatch(SECRETS);
});

test('une erreur pendant le démarrage est vue', async ({page}) => {
  const base = await visiter(page, {donnees: DONNEES, avant: casser});
  await expect.poll(() => base.recues.length).toBe(1);
  expect(JSON.parse(base.recues[0].corps)).toMatchObject({p_ecran: 'demarrage', p_type: 'TypeError'});
});

test('une image absente ou un avertissement du navigateur ne partent pas', async ({page}) => {
  const base = await visiter(page, {donnees: DONNEES});
  await page.evaluate(() => {
    document.body.append(Object.assign(new Image(), {src: 'absente.webp'}));
    dispatchEvent(new ErrorEvent('error', {message: 'ResizeObserver loop', filename: location.href}));
    setTimeout(() => {
      throw new Error('une extension');
    });
  });
  await unPeu(page);
  expect(base.recues).toEqual([]);
});

test('la version publiée ne joint que la production ; l’ancienne adresse et le local, rien', async ({
  page,
  context,
}) => {
  const publiee = await visiter(page, {
    adresse: 'https://zahrati.app/',
    construction: 'dist-test',
    donnees: DONNEES,
  });
  await ouvrirCasse(page, 'jardin');
  await expect.poll(() => publiee.recues.length).toBe(1);
  expect(new URL(publiee.recues[0].url).hostname).toBe('bvosethvvzxayzbylsbp.supabase.co');
  for (const adresse of ['https://abdomane.github.io/HolidaysApp/', 'http://127.0.0.1:1/']) {
    const autre = await context.newPage();
    const base = await visiter(autre, {adresse, construction: 'dist-test', donnees: DONNEES});
    await espaceParent(autre, 'reglages');
    await expect(autre.locator('#c-set')).toBeVisible();
    await expect(autre.locator('#c-rap'), adresse).toHaveCount(0);
    await autre.click('#rendre');
    await ouvrirCasse(autre, 'jardin');
    await unPeu(autre);
    expect(base.recues, adresse).toEqual([]);
  }
});

test('hors connexion, le rapport attend l’ouverture suivante ; fonction absente, silence', async ({page}) => {
  const base = await visiter(page, {donnees: DONNEES});
  base.statut = 0;
  await ouvrirCasse(page, 'jardin');
  await expect.poll(() => base.recues.length).toBe(1);
  await unPeu(page);
  expect(base.recues).toHaveLength(1);
  base.statut = 404;
  await page.reload();
  await expect.poll(() => base.recues.length).toBe(2);
  await ouvrirCasse(page, 'habitudes');
  await page.reload();
  await unPeu(page);
  expect(base.recues).toHaveLength(2);
});

test('opposition sur la tablette : rien ne part plus, même après une restauration ou « Tout effacer »', async ({
  page,
}) => {
  const base = await visiter(page, {donnees: DONNEES});
  await espaceParent(page, 'reglages');
  await expect(page.locator('#rap')).toBeChecked();
  await page.locator('#rap').uncheck();
  await expect(page.locator('#toast')).toHaveText('Plus aucun rapport ne sera envoyé');
  await expect(page.locator('#rap')).toBeFocused();
  await page.fill('#bk-in', JSON.stringify(DONNEES));
  await page.click('[data-act="bk-load"]');
  await page.click('[data-act="bk-load-ok"]');
  await expect(page.locator('#toast')).toContainText('Sauvegarde restaurée');
  await page.reload();
  await ouvrirCasse(page, 'jardin');
  await unPeu(page);
  expect(base.recues).toEqual([]);
  await page.reload();
  await espaceParent(page, 'reglages');
  await expect(page.locator('#rap')).not.toBeChecked();
  await page.click('[data-act="reset"]');
  await page.click('[data-act="reset-ok"]');
  await expect(page.locator('#accueil')).toBeVisible();
  await page.click('[data-act="ac-enfant"]');
  await expect(page.locator('#ob-pin')).toBeVisible();
  await expect(page.locator('.rapl'), 'rien à annoncer : rien ne part').toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem('zahrati.rapports'))).toBe('non');
});

test('« Tout effacer » efface les rapports qui attendent', async ({page}) => {
  const base = await visiter(page, {donnees: DONNEES});
  base.statut = 0;
  await ouvrirCasse(page, 'jardin');
  await expect.poll(() => base.recues.length).toBe(1);
  await page.reload();
  await espaceParent(page, 'reglages');
  await page.click('[data-act="reset"]');
  await page.click('[data-act="reset-ok"]');
  await expect(page.locator('#accueil')).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('zahrati.erreurs'))).toBeNull();
});

test('premier lancement : la ligne est en bas de la fiche, sous le code parent, pas sur la première page', async ({
  page,
}) => {
  await visiter(page);
  const ligne = page.locator('.rapl');
  for (const [langue, debut] of [
    ['fr', 'Si l’application a un problème, elle envoie un rapport technique'],
    ['ar', 'إذا حدثت مشكلة في التطبيق'],
  ]) {
    await page.locator(`label:has([name="ob-lang"][value="${langue}"])`).click();
    await expect(page.locator('#accueil')).toBeVisible();
    await expect(ligne).toHaveCount(0);
    await page.click('[data-act="ac-enfant"]');
    await expect(page.locator('#ob-pin2 ~ .rapl')).toContainText(debut);
    if (langue === 'ar') await expect(ligne).not.toContainText(/[a-z]/i);
    // le parent la voit en même temps que le bouton qui termine la fiche
    await page.locator('#ob .btn').scrollIntoViewIfNeeded();
    await expect(page.locator('#ob .btn')).toBeInViewport({ratio: 1});
    await expect(ligne).toBeInViewport({ratio: 1});
    expect(await sansDebordement(page)).toBe(true);
    await page.click('[data-act="ac-retour"]');
  }
});

test('« Moi, le parent », puis « Retour » : la page quittée ne laisse pas de case cachée', async ({page}) => {
  await visiter(page);
  await page.click('[data-act="fa-ouvrir"]');
  await expect(page.locator('#rap')).toBeChecked();
  await page.click('[data-act="fa-retour"]');
  await expect(page.locator('#accueil')).toBeVisible();
  await expect(page.locator('#rap')).toHaveCount(0);
});

test('ajouter un enfant plus tard ne montre pas la ligne', async ({page}) => {
  await visiter(page, {donnees: DONNEES});
  await espaceParent(page, 'enfants');
  await page.click('[data-act="kid-add"]');
  await expect(page.locator('#kf')).toBeVisible();
  await expect(page.locator('#sheet .rapl')).toHaveCount(0);
});

test('une tablette déjà installée : la ligne est dans l’espace parent, le réglage aussi, dans les deux langues', async ({
  page,
}) => {
  await visiter(page, {donnees: DONNEES});
  for (const vue of ['aujourdhui', 'habitudes', 'jardin', 'tresor']) {
    await onglet(page, vue);
    await expect(page.locator(BORD)).toBeHidden();
  }
  for (const langue of ['fr', 'ar']) {
    if (langue === 'ar') {
      await page.click('#rendre');
      await changerLangue(page, 'ar');
    }
    await espaceParent(page, '');
    await expect(page.locator(BORD)).toBeVisible();
    expect(await sansDebordement(page)).toBe(true);
    await rubrique(page, 'reglages');
    await expect(page.locator(BORD)).toHaveCount(0);
    await expect(page.locator('#c-rap')).toBeVisible();
    expect(await sansDebordement(page)).toBe(true);
    const mots = page.locator('#c-rap');
    if (langue === 'ar') await expect(mots).not.toContainText(/[a-z]/i);
    else await expect(mots).toContainText('Il est effacé après 30 jours.');
  }
});

test('le téléphone du parent : même ligne, même réglage, même avant de se connecter', async ({page}) => {
  const copies = enfants().map(k => ligne(k));
  const base = await visiter(page, {telephone: {copies}});
  await page.click('[data-act="fa-ouvrir"]');
  await expect(page.locator('#rap')).toBeChecked();
  await page.click('[data-act="fa-retour"]');
  await connecter(page);
  await expect(page.locator('#sf-body .rapl')).toBeVisible();
  await ouvrirCompte(page);
  await page.locator('#rap').uncheck();
  await expect(page.locator('#toast')).toHaveText('Plus aucun rapport ne sera envoyé');
  expect(await sansDebordement(page)).toBe(true);
  await page.evaluate(casser, MESSAGE);
  await page.click('#sf-ret');
  await unPeu(page);
  expect(base.recues).toEqual([]);
  await page.evaluate(() => localStorage.removeItem('zahrati.rapports'));
  await page.reload();
  await expect(page.locator('#sf-body .sfk')).toHaveCount(2);
  await page.evaluate(casser, MESSAGE);
  await ouvrirCompte(page);
  await expect.poll(() => base.recues.length).toBe(1);
  expect(JSON.parse(base.recues[0].corps)).toMatchObject({p_ecran: 'telephone', p_type: 'TypeError'});
});
