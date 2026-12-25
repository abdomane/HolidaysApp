// Écran Résultats (trois colonnes), pièces d'or lisibles, sourates déjà révisées, plages de sourates.
import {expect, test} from '@playwright/test';
import {enfant, famille, jour, journee, malus} from '../fixtures/jeux.js';
import {composer, espaceParent, fermer, lire, onglet, ouvrir} from '../support/app.js';

const jeu = lang => {
  const k = enfant('k1', 'Enfant A', {
    jours: {[jour(22)]: journee(), [jour(23)]: journee({sourates: 5})},
    bonus: 3,
  });
  k.ba = {
    req: [{id: 'q1aaaaaa', t: 'Aider', k: '', c: 2, note: '', at: 1}],
    got: [{id: 'g1aaaaaaa', t: 'Lire le Coran', k: 'coran', n: 6, at: 1}],
    conv: [],
    creq: [],
  };
  const fam = {malus: {[k.gid]: {mal0000001: malus('mal0000001', 2)}}};
  return {...famille([k], {fam, mco: {c: 1, u: 1}}), lang};
};

for (const lang of ['fr', 'ar'])
  test(`écran Résultats : compteurs et trois colonnes (${lang})`, async ({page}) => {
    const erreurs = await ouvrir(page, jeu(lang));
    await onglet(page, 'tresor');
    await expect(page.locator('#tr-c')).toHaveText('6');
    await expect(page.locator('#tr-m')).toContainText('2');
    await expect(page.locator('#tr-n')).not.toHaveText('0');
    // le détail des étoiles : la somme des lignes « gagnées » égale le total gagné
    const lignes = await page.locator('#tr-st .dtl .gain').allTextContents();
    const somme = lignes.reduce((a, t) => a + Number(t.replace(/\D/g, '')), 0);
    const gagnees = Number(await page.locator('#tr-st .dtb li:first-child .v').textContent());
    expect(somme).toBe(gagnees);
    // les trois colonnes sont côte à côte sur grand écran
    await expect(page.locator('#tr-earn li')).toHaveCount(5);
    await page.setViewportSize({width: 1200, height: 900});
    const haut = async s => (await page.locator(s).first().boundingBox()).y;
    const x = async s => (await page.locator(s).first().boundingBox()).x;
    expect(await haut('.tcol >> nth=0')).toBeCloseTo(await haut('.tcol >> nth=1'), 0);
    expect(await haut('.tcol >> nth=1')).toBeCloseTo(await haut('.tcol >> nth=2'), 0);
    expect(
      new Set([await x('.tcol >> nth=0'), await x('.tcol >> nth=1'), await x('.tcol >> nth=2')]).size,
    ).toBe(3);
    expect(erreurs).toEqual([]);
  });

for (const lang of ['fr', 'ar'])
  test(`les Résultats en trois onglets : un seul à la fois, avec son adresse (${lang})`, async ({page}) => {
    const erreurs = await ouvrir(page, jeu(lang));
    await onglet(page, 'tresor');
    const onglets = page.locator('#v-tresor [role="tab"]');
    await expect(onglets).toHaveText(
      lang === 'fr' ? ['Résultats', 'Récompenses', 'Badges'] : ['النتائج', 'المكافآت', 'الشارات'],
    );
    const vu = async n => {
      await expect(page.locator('#v-tresor [role="tabpanel"]:visible')).toHaveAttribute('id', `tr-p${n}`);
      await expect(page.locator('#v-tresor [aria-selected="true"]')).toHaveAttribute('id', `tr-o${n}`);
      await expect(page.locator('#tr-c')).toBeVisible(); // les compteurs restent
    };
    await vu(1);
    await onglets.nth(1).click();
    await vu(2);
    await expect(page).toHaveURL(/#tresor\/recompenses$/);
    // au clavier, la flèche suit le sens de lecture
    await page.keyboard.press(lang === 'fr' ? 'ArrowRight' : 'ArrowLeft');
    await vu(3);
    await expect(onglets.nth(2)).toBeFocused();
    await page.keyboard.press('Home');
    await vu(1);
    await page.keyboard.press('End');
    await page.reload();
    await fermer(page);
    await vu(3);
    // la barre du bas revient au premier onglet
    await onglet(page, 'tresor');
    await vu(1);
    await expect(page).toHaveURL(/#tresor$/);
    // l'adresse d'un onglet inconnu montre le premier
    await page.evaluate(() => (location.hash = 'tresor/autre'));
    await vu(1);
    // aucun nom d'onglet ne déborde sur un petit téléphone
    await page.setViewportSize({width: 320, height: 640});
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    expect(erreurs).toEqual([]);
  });

for (const lang of ['fr', 'ar'])
  test(`le nombre de pièces d’or proposé reste lisible dans la fenêtre de validation (${lang})`, async ({
    page,
  }) => {
    await ouvrir(page, jeu(lang));
    await onglet(page, 'tresor');
    await page.click('#tr-ba [data-act="ba-ok"]');
    await composer(page);
    const choisi = page.locator('#shc .chip[aria-pressed="true"]');
    await expect(choisi).toHaveText('2');
    const [texte, fond] = await choisi.evaluate(e => {
      const c = getComputedStyle(e);
      return [c.color, c.backgroundColor];
    });
    expect(texte).not.toBe(fond);
    expect(fond).not.toBe('rgba(0, 0, 0, 0)');
  });

test('une sourate déjà révisée un autre jour est grisée, puis plus rien quand le tour est fini', async ({
  page,
}) => {
  const k = enfant('k1', 'Enfant A', {jours: {[jour(22)]: {j: [114, 113]}}});
  await ouvrir(page, famille([k]));
  await page.click('[data-act="juz"]');
  await expect(page.locator('#shc .sb.past')).toHaveCount(2);
  await expect(page.locator('#shc .sb.past[data-n="114"]')).toBeVisible();
  await expect(page.locator('#shc .sb.past[data-n="110"]')).toHaveCount(0);
  // on peut encore la toucher : elle perd alors son gris
  await page.click('#shc .sb[data-n="114"]');
  await expect(page.locator('#shc .sb[data-n="114"]')).toHaveClass(/\bon\b/);
  await expect(page.locator('#shc .sb.past:not(.on)')).toHaveCount(1);
});

for (const lang of ['fr', 'ar'])
  test(`espace parent : la liste garde sa place et une plage de sourates s’ajoute d’un coup (${lang})`, async ({
    page,
  }) => {
    const k = enfant('k1', 'Enfant A', {reglages: {rev: {t: 'Test', auto: false, l: [1]}}});
    const erreurs = await ouvrir(page, {...famille([k]), lang});
    await espaceParent(page, 'plans');
    await page.locator('#r-pick summary').click();
    // un choix tout en bas de la liste ne la remonte plus
    const liste = page.locator('#r-pick .pg2');
    await liste.evaluate(e => (e.scrollTop = e.scrollHeight));
    const avant = await liste.evaluate(e => e.scrollTop);
    expect(avant).toBeGreaterThan(100);
    await page.click('#r-pick [data-act="revt"][data-n="100"]');
    await expect(page.locator('#r-pick [data-n="100"]')).toHaveAttribute('aria-pressed', 'true');
    expect(await page.locator('#r-pick .pg2').evaluate(e => e.scrollTop)).toBeGreaterThan(avant - 5);
    // la plage 112 à 114 par défaut
    await page.click('[data-act="rg-add"]');
    await expect.poll(async () => (await lire(page)).kids[0].s.rev.l).toEqual([114, 113, 112, 100, 1]);
    await page.click('[data-act="rg-del"]');
    await expect.poll(async () => (await lire(page)).kids[0].s.rev.l).toEqual([100, 1]);
    expect(erreurs).toEqual([]);
  });

test('récompenses : deux par ligne sur téléphone, trois par ligne sur grand écran', async ({page}) => {
  const k = enfant('k1', 'Enfant A', {jours: {[jour(19)]: journee()}});
  k.rw = {
    list: ['A', 'B', 'C', 'D'].map((t, i) => ({id: `r${i + 1}`, t, c: 5})),
    req: [],
    got: [],
  };
  await ouvrir(page, famille([k]));
  await onglet(page, 'tresor');
  await page.click('#tr-o2');
  const hauts = () =>
    page.locator('#tr-rw .rw').evaluateAll(l => l.map(e => Math.round(e.getBoundingClientRect().top)));
  // téléphone (390 px) : deux cartes illustrées par ligne
  const tel = await hauts();
  expect(tel).toHaveLength(4);
  expect(tel[0]).toBe(tel[1]);
  expect(tel[2]).toBe(tel[3]);
  expect(tel[2]).toBeGreaterThan(tel[0]);
  // grand écran : trois par ligne
  await page.setViewportSize({width: 1200, height: 900});
  const large = await hauts();
  expect(large[0]).toBe(large[1]);
  expect(large[1]).toBe(large[2]);
  expect(large[3]).toBeGreaterThan(large[0]);
});
