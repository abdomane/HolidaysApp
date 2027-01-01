// Créer, clôturer et supprimer un défi depuis le téléphone du parent, pour sa famille ou pour un seul groupe.
import {defi, jour} from '../fixtures/jeux.js';
import {ouvrir} from '../support/app.js';
import {connecter, enfants, ligne, serveurParent} from '../support/serveur-parent.js';
import {expect, test} from '../support/test.js';

const [A, B, C, D] = ['GIDTEST000k1', 'GIDTEST000k2', 'GIDCOUSIN001', 'GIDAMI000001'];
const T = {
  fr: {
    noms: ['Enfant A', 'Enfant B'],
    cousin: 'Cousin',
    ami: 'Ami',
    groupes: ['Les cousins', 'Les amis'],
    defi: 'Duel',
  },
  ar: {
    noms: ['سلمى', 'يونس'],
    cousin: 'آدم',
    ami: 'ريان',
    groupes: ['أبناء العم', 'الأصدقاء'],
    defi: 'تحدي رمضان',
  },
};

/* La famille (A et B), un cousin dans g1 et un ami dans g2 ; A est partagé dans les deux groupes, B dans g1. */
async function ouvrirDefis(page, {lang = 'fr', defis = {}} = {}) {
  const t = T[lang];
  const fiche = (n, fa, gr, faites) => ({
    p: {n, g: 'm', th: 'ocean'},
    j: {[jour(23)]: [faites, 5, faites === 5 ? 1 : 0]},
    fa,
    gr,
    u: 1,
  });
  const dfs = {
    enfants: {
      [A]: fiche(t.noms[0], true, ['g1', 'g2'], 5),
      [B]: fiche(t.noms[1], true, ['g1'], 2),
      [C]: fiche(t.cousin, false, ['g1'], 3),
      [D]: fiche(t.ami, false, ['g2'], 3),
    },
    defis,
  };
  const groupe = (id, nom) => ({
    id,
    nom,
    etat: 'membre',
    creatrice: true,
    familles: [],
    demandes: [],
    partages: [],
  });
  const gf = {enfants: [], groupes: [groupe('g1', t.groupes[0]), groupe('g2', t.groupes[1])]};
  const recues = [];
  const etat = {copies: enfants(t.noms).map(k => ligne(k)), gf, dfs};
  etat.repondreGf = (nom, c) => {
    recues.push([nom, c]);
    if (etat.refus) return {refus: etat.refus};
    if (nom === 'creer_defi') dfs.defis[c.p_id] = {...c.p_contenu, gr: c.p_groupe, au: false};
    if (nom === 'clore_defi') Object.assign(dfs.defis[c.p_id], {fin: c.p_fin});
    if (nom === 'supprimer_defi') delete dfs.defis[c.p_id];
    return {};
  };
  await serveurParent(page, etat);
  const erreurs = await ouvrir(page);
  if (lang === 'ar') await page.locator('label:has([name="ob-lang"][value="ar"])').click();
  await connecter(page);
  const sousTitre = {fr: 'Créer un défi, voir ceux en cours', ar: 'إنشاء تحدٍّ والاطّلاع على التحديات الجارية'};
  await expect(page.locator('[data-act="fa-defis"] small')).toHaveText(sousTitre[lang]);
  await page.click('[data-act="fa-defis"]');
  return {etat, recues, erreurs};
}
const AUCUN = {
  fr: ['après la prochaine connexion de leur tablette', 'Ouvrez « Groupes » pour en partager'],
  ar: ['بعد الاتصال القادم للوحتهم', 'افتحوا «المجموعات»'],
};
const coches = page => page.locator('[name="df-k"]').evaluateAll(l => l.map(x => [x.value, x.checked]));
const photo = async (page, nom) =>
  process.env.VUE &&
  page.screenshot({path: `${process.env.VUE}/${nom}.png`, animations: 'disabled', fullPage: true});

for (const lang of ['fr', 'ar']) {
  test(`sans enfant à choisir, le défi dit quoi faire (${lang})`, async ({page}) => {
    const {etat, erreurs} = await ouvrirDefis(page, {lang});
    etat.dfs.enfants = {};
    await page.click('#sf-lire');
    await expect(page.locator('#c-defis')).toContainText(AUCUN[lang][0]);
    await page.locator('label:has([name="df-gr"][value="g1"])').click();
    await expect(page.locator('#c-defis')).toContainText(AUCUN[lang][1]);
    await photo(page, `defi-sans-enfant-${lang}`);
    expect(erreurs).toEqual([]);
  });

  test(`créer un défi pour un seul groupe, sur une mission (${lang})`, async ({page}) => {
    const t = T[lang];
    const {recues, erreurs} = await ouvrirDefis(page, {lang});
    // en famille : les enfants de la maison, jamais ceux des autres
    expect(await coches(page)).toEqual([
      [A, true],
      [B, true],
    ]);
    await page.locator('label:has([name="df-gr"][value="g2"])').click();
    expect(await coches(page)).toEqual([
      [A, false],
      [D, false],
    ]);
    await page.locator('label:has([name="df-gr"][value="g1"])').click();
    expect(await coches(page)).toEqual([
      [A, false],
      [B, false],
      [C, false],
    ]);
    await page.click('[data-act="df-add"]');
    await expect(page.locator('#toast')).toContainText(
      lang === 'fr' ? 'au moins deux enfants' : 'طفلين على الأقل',
    );
    for (const g of [A, C]) await page.locator(`label:has([name="df-k"][value="${g}"])`).click();
    await page.selectOption('#df-m', 'l');
    await page.fill('#df-t', t.defi);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(
      0,
    );
    if (lang === 'ar')
      await expect(page.locator('#c-defis')).not.toContainText(/[a-zà-ÿ]{3,}/i, {useInnerText: true});
    await photo(page, `defi-telephone-${lang}`);
    await page.click('[data-act="df-add"]');
    await expect(page.locator('#c-defis .dfrow')).toContainText([t.defi]);
    await expect(page.locator('#c-defis .dfrow')).toContainText(t.groupes[0]);
    const [nom, {p_groupe: gr, p_contenu: c}] = recues[0];
    expect([recues.length, nom, gr, c.m, c.k]).toEqual([1, 'creer_defi', 'g1', 'l', [A, C]]);
    expect(erreurs).toEqual([]);
  });
}

test('clôturer fige le classement, puis supprimer', async ({page}) => {
  const {recues} = await ouvrirDefis(page, {
    defis: {defitest01: {...defi('defitest01', 'c', [A, B]), gr: null}},
  });
  await page.click('[data-act="df-close"]');
  await page.click('#shc [data-act="df-close-ok"]');
  await expect(page.locator('#toast')).toContainText('Défi clôturé');
  const [nom, {p_id: id, p_fin: fin}] = recues[0];
  expect([nom, id, fin.w, fin.cl.map(x => x[0])]).toEqual(['clore_defi', 'defitest01', [A], [A, B]]);
  await expect(page.locator('[data-act="df-close"]')).toHaveCount(0);
  await page.click('[data-act="df-del"]');
  await page.click('#shc [data-act="df-del-ok"]');
  await expect(page.locator('.dfrow')).toHaveCount(0);
  expect(recues[1]).toEqual(['supprimer_defi', {p_id: 'defitest01'}]);
});

test('le défi d’une autre famille se lit sans se modifier', async ({page}) => {
  await ouvrirDefis(page, {defis: {defitest01: {...defi('defitest01', 'c', [A, C]), gr: 'g1', au: true}}});
  await expect(page.locator('.dfrow')).toContainText('Créé par une autre famille');
  await expect(page.locator('.dfrow button')).toHaveCount(0);
});

test('un refus de la base garde la saisie', async ({page}) => {
  const {etat} = await ouvrirDefis(page);
  etat.refus = 'participants refusés';
  await page.fill('#df-t', 'Duel');
  await page.click('[data-act="df-add"]');
  await expect(page.locator('#toast')).toContainText('n’est plus partagé');
  await expect(page.locator('#df-t')).toHaveValue('Duel');
});

test('sans la migration 15, pas de bouton « Défis »', async ({page}) => {
  await serveurParent(page, {copies: enfants().map(k => ligne(k))});
  await ouvrir(page);
  await connecter(page);
  await expect(page.locator('#sf-body .sfk')).toHaveCount(2);
  await expect(page.locator('[data-act="fa-defis"]')).toHaveCount(0);
});
