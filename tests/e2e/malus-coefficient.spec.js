// Coefficient des malus : à 0 (par défaut) l'enfant ne voit aucun malus ; au-dessus, il les retrouve.
import {enfant, famille, jour, journee, malus} from '../fixtures/jeux.js';
import {espaceParent, lire, onglet, ouvrir, uneMinutePlusTard} from '../support/app.js';
import {fausseFamille} from '../support/faux-famille.js';
import {connecter, ligne, ouvrirEnfant, ouvrirRubrique, serveurParent} from '../support/serveur-parent.js';
import {expect, test} from '../support/test.js';

const GID = 'GIDTEST000k1';
// 3, plus 5 rattrapé (2) : 5 étoiles de malus, sur 7 gagnées
const MALUS = {mal0000001: malus('mal0000001', 3), mal0000002: malus('mal0000002', 5, 1)};
const uneJournee = () => enfant('k1', 'Enfant A', {jours: {[jour(19)]: journee()}});
const jeu = (lang, plus = {}) => ({
  ...famille([uneJournee()], {fam: {malus: {[GID]: MALUS}}, ...plus}),
  lang,
});
const photo = async (page, nom) =>
  process.env.VUE &&
  page.screenshot({path: `${process.env.VUE}/${nom}.png`, animations: 'disabled', fullPage: true});
const mesure = page => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
const coef = (page, v) => page.locator(`#mco label:has([value="${v}"])`).click();

const TEXTES = {
  fr: {
    portee: 'anciens compris',
    aucune: 'Aucune n’est retirée',
    moitie: 'Retirées : 2 étoiles (la moitié)',
    enfantMoitie: 'Les malus comptent pour moitié : 2 étoiles retirées en tout.',
    telephone: {
      0: 'Coefficient 0 : les malus ne retirent aucune étoile.',
      0.5: 'Coefficient 0,5 : les malus retirent la moitié des étoiles notées.',
      1: 'Coefficient 1 : les malus retirent leurs étoiles en entier.',
    },
  },
  ar: {
    portee: 'القديمة منها أيضًا',
    aucune: 'لا يُخصم منها شيء',
    moitie: 'المخصوم منها: نجمتان (النصف)',
    enfantMoitie: 'تُحسب الخصومات بالنصف: مجموع المخصوم نجمتان.',
    telephone: {
      0: 'المعامل 0: الخصومات لا تُنقص أي نجمة.',
      0.5: 'المعامل 0,5: الخصومات تُنقص نصف النجوم المسجَّلة.',
      1: 'المعامل 1: الخصومات تُنقص نجومها كاملة.',
    },
  },
};

const traces = async page => {
  await expect(page.locator('#tr-earn li')).toHaveCount(4);
  await expect(page.locator('#tr-earn')).not.toContainText('−?');
  await expect(page.locator('.trbig.tma')).toBeHidden();
  await expect(page.locator('#tr-mal')).toBeHidden();
  await expect(page.locator('#v-tresor h2[data-t="mlt"]')).toBeHidden();
  const lu = {useInnerText: true};
  await expect(page.locator('#tr-p1')).not.toContainText(/malus|خصم|خصوم|دَين|[Dd]ette/, lu);
};

for (const [lang, T] of Object.entries(TEXTES)) {
  test(`par défaut, coefficient 0 : l’enfant ne voit aucun malus (${lang})`, async ({page}) => {
    const erreurs = await ouvrir(page, jeu(lang));
    await onglet(page, 'tresor');
    await expect(page.locator('#tr-n')).toHaveText('7');
    await traces(page);
    expect(await mesure(page)).toBe(true);
    await photo(page, `coef0-enfant-${lang}`);
    expect(erreurs).toEqual([]);
  });

  test(`le parent règle le coefficient ; les malus ne sont jamais effacés (${lang})`, async ({page}) => {
    const erreurs = await ouvrir(page, jeu(lang));
    await espaceParent(page, 'defis');
    const carte = page.locator('#c-malus');
    await expect(page.locator('#mco input:checked')).toHaveValue('0');
    await expect(carte).toContainText(T.portee);
    await expect(carte).toContainText(T.aucune);
    await expect(carte.locator('.mh')).toHaveCount(2);
    await photo(page, `coef0-parent-${lang}`);

    await coef(page, '0.5');
    await expect(carte).toContainText(T.moitie);
    expect(await mesure(page)).toBe(true);
    await photo(page, `coef05-parent-${lang}`);
    await onglet(page, 'tresor');
    await expect(page.locator('#tr-n')).toHaveText('5');
    await expect(page.locator('#tr-m')).toContainText('−2');
    await expect(page.locator('#tr-mal')).toContainText(T.enfantMoitie);
    await expect(page.locator('#tr-mal .mals li')).toHaveCount(2);
    await expect(page.locator('#tr-earn')).toContainText('−?');
    await photo(page, `coef05-enfant-${lang}`);

    await espaceParent(page, 'defis');
    await coef(page, '1');
    await onglet(page, 'tresor');
    await expect(page.locator('#tr-n')).toHaveText('2');
    await expect(page.locator('#tr-m')).toContainText('−5');
    await expect(page.locator('#tr-mal')).not.toContainText(T.enfantMoitie);
    await photo(page, `coef1-enfant-${lang}`);

    await espaceParent(page, 'defis');
    await coef(page, '0');
    await onglet(page, 'tresor');
    await expect(page.locator('#tr-n')).toHaveText('7');
    await traces(page);
    await expect.poll(async () => (await lire(page)).mco.c).toBe(0);
    const apres = await lire(page);
    expect(apres.mco.u).toBeGreaterThan(0);
    expect(apres.fam.malus[GID]).toEqual(MALUS);
    expect(erreurs).toEqual([]);
  });
}

test('la dette suit le coefficient : aucune à 0', async ({page}) => {
  const enorme = {[GID]: {mal0000001: malus('mal0000001', 50)}};
  await ouvrir(page, jeu('fr', {fam: {malus: enorme}}));
  await onglet(page, 'tresor');
  await expect(page.locator('#tr-n')).toHaveText('7');
  await expect(page.locator('#tr-sub')).not.toContainText('dette');
  await espaceParent(page, 'defis');
  await coef(page, '0.5');
  await onglet(page, 'tresor');
  await expect(page.locator('#tr-n')).toHaveText('0');
  await expect(page.locator('#tr-sub')).toContainText('18');
});

test('à 0,5, un malus d’une étoile reste visible même s’il n’en retire aucune', async ({page}) => {
  const petit = {[GID]: {mal0000001: malus('mal0000001', 1)}};
  await ouvrir(page, jeu('fr', {fam: {malus: petit}, mco: {c: 0.5, u: 1}}));
  await onglet(page, 'tresor');
  await expect(page.locator('#tr-msub')).not.toContainText('aucun malus');
  await expect(page.locator('#tr-mal .mals li')).toHaveCount(1);
});

test('donner un malus à 0 : le message dit qu’aucune étoile n’est retirée', async ({page}) => {
  await ouvrir(page, jeu('fr'));
  await espaceParent(page, 'defis');
  await page.click('[data-act="mal-add"] >> nth=0');
  await expect(page.locator('#toast')).toContainText('Aucune étoile retirée');
});

test('à la réception d’un malus, l’enfant n’est prévenu que si le coefficient n’est pas à 0', async ({
  page,
}) => {
  const serveur = fausseFamille({a: {famille: 'f1', enfants: [GID]}});
  await serveur.relier(page, 'a');
  // donné il y a une heure : au-delà d'un jour, il n'est plus annoncé
  const at = Date.parse(`${jour(24)}T11:00:00+01:00`);
  const arrive = async id => {
    (serveur.base.malus.f1 ||= {})[GID] = {[id]: {...malus(id, 3), at}};
    await uneMinutePlusTard(page);
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    await expect.poll(async () => (await lire(page)).fam.malus[GID]?.[id]?.v).toBe(3);
  };
  await ouvrir(page, famille([uneJournee()]), {horlogeQuiAvance: true});
  await expect.poll(() => serveur.base.enfants[GID]).toBeTruthy();
  await arrive('mal0000001');
  await expect(page.locator('#toast')).not.toContainText('Nouveau malus');
  await espaceParent(page, 'defis');
  await coef(page, '1');
  await arrive('mal0000002');
  await expect(page.locator('#toast')).toContainText('Nouveau malus');
});

for (const [lang, T] of Object.entries(TEXTES))
  test(`le téléphone calcule avec le coefficient de la tablette et le dit (${lang})`, async ({page}) => {
    const k = uneJournee();
    const copie = c => ({
      ...ligne(k),
      contenu: {...ligne(k).contenu, malus: MALUS, coefMalus: c},
    });
    const etat = {copies: [copie(0.5)]};
    await serveurParent(page, etat);
    const erreurs = await ouvrir(page);
    if (lang === 'ar') await page.locator('label:has([name="ob-lang"][value="ar"])').click();
    await connecter(page);
    await ouvrirEnfant(page);
    await expect(page.locator('#sf-body .sfn b').first()).toHaveText('5');
    await ouvrirRubrique(page, 'defis');
    await expect(page.locator('#sf-body')).toContainText(T.telephone['0.5']);
    expect(await mesure(page)).toBe(true);
    await photo(page, `coef05-telephone-${lang}`);
    expect(erreurs).toEqual([]);
  });

/* Le téléphone d'un parent, avec la copie d'une tablette au coefficient c. */
async function telephoneDuParent(page, lang, c) {
  const k = uneJournee();
  const etat = {copies: [{...ligne(k), contenu: {...ligne(k).contenu, malus: MALUS, coefMalus: c}}]};
  await serveurParent(page, etat);
  const erreurs = await ouvrir(page);
  if (lang === 'ar') await page.locator('label:has([name="ob-lang"][value="ar"])').click();
  await connecter(page);
  await ouvrirEnfant(page);
  await ouvrirRubrique(page, 'defis');
  return {etat, erreurs};
}
const coefEnLigne = etat =>
  (etat.reglages?.lignes || []).filter(l => l.genre === 'coef').map(l => [l.contenu.c, l.version]);
const choisir = (page, v) => page.locator(`#fa-mco label:has([value="${v}"])`).click();
const coche = page => page.locator('#fa-mco input:checked');

const REGLAGE = {
  fr: {tous: 'Ce coefficient vaut pour tous vos enfants', panne: 'Le service a un problème'},
  ar: {tous: 'هذا المعامل يخصّ كل أطفالكم', panne: 'هناك مشكلة في الخدمة'},
};

for (const [lang, T] of Object.entries(TEXTES))
  test(`le téléphone règle le coefficient pour toute la famille (${lang})`, async ({page}) => {
    const {etat, erreurs} = await telephoneDuParent(page, lang, 0);
    await expect(coche(page)).toHaveValue('0');
    await expect(page.locator('#sf-body')).toContainText(REGLAGE[lang].tous);
    await choisir(page, '0.5');
    await expect.poll(() => coefEnLigne(etat)).toEqual([[0.5, 1]]);
    expect(etat.reglages.lignes.find(l => l.genre === 'coef')).toMatchObject({
      enfant_gid: 'FAMILLE',
      local_id: 'coef',
    });
    await expect(coche(page)).toHaveValue('0.5');
    await expect(page.locator('#sf-body')).toContainText(T.telephone['0.5']);
    expect(await mesure(page)).toBe(true);
    await photo(page, `coef-reglage-telephone-${lang}`);
    await choisir(page, '1');
    await expect.poll(() => coefEnLigne(etat)).toEqual([[1, 2]]);
    /* la phrase ne change qu'une fois le réglage relu : la panne ne doit pas tomber avant */
    await expect(page.locator('#sf-body')).toContainText(T.telephone['1']);
    await expect(coche(page)).toHaveValue('1');

    /* en cas d'échec, rien ne change et le parent le sait */
    etat.reglages.panne = 503;
    await choisir(page, '0');
    await expect(page.locator('#toast')).toContainText(REGLAGE[lang].panne);
    await expect(coche(page)).toHaveValue('1');
    expect(erreurs).toEqual([]);
  });
