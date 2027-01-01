// « J'ai récité » : l'enfant déclare, le parent répond dans son espace, l'enfant fête en reprenant la tablette.
import {AUJOURDHUI, enfant, famille, jour, journee} from '../fixtures/jeux.js';
import {espaceParent, fermer, lire, ouvrir} from '../support/app.js';
import {expect, test} from '../support/test.js';

const T = {
  fr: {
    bouton: 'J’ai récité',
    attente: 'En attente de Papa ou Maman',
    declare: 'Tu as dit que tu as récité toute la sourate Al-\u2060Hashr. Papa ou Maman va te répondre.',
    presque: 'Pas encore, mais tu y es presque',
    ligne: 'Toute la sourate Al-\u2060Hashr',
    detail: 'Récitation · aujourd’hui',
    hier: 'Récitation · hier',
    boutons: ['Confirmer', 'Pas encore'],
    definitif: 'Vous ne pourrez plus l’annuler.',
    fete: 'Sourate récitée',
    interdit: 'Papa ou Maman valide',
  },
  ar: {
    bouton: 'لقد سمّعتُ',
    attente: 'بانتظار بابا أو ماما',
    declare: 'قلتِ إنكِ سمّعتِ سورة الحشر كاملة. سيجيبكِ بابا أو ماما.',
    presque: 'ليس بعد، لكنكِ اقتربتِ',
    ligne: 'سورة الحشر كاملة',
    detail: 'تسميع · اليوم',
    hier: 'تسميع · أمس',
    boutons: ['تأكيد', 'ليس بعد'],
    definitif: 'لن يمكنكم إلغاء التأكيد بعد ذلك.',
    fete: 'تمّ التسميع',
    interdit: 'يؤكّد التسميع',
  },
};
const midi = d => new Date(`${d}T12:00:00+01:00`);
/* Le plan finit aujourd'hui : c'est le jour de la récitation. */
const recitant = (id, nom, {versets = 24, ...plus} = {}) =>
  enfant(id, nom, {
    reglages: {end: AUJOURDHUI, pid: `plan${id}aaaa`},
    jours: {[jour(19)]: journee({versets}), [AUJOURDHUI]: journee({versets: 0})},
    ...plus,
  });
const deux = lang => famille([recitant('k1', 'Enfant A'), recitant('k2', 'Enfant B')], {lang, v: 4});
const choisir = async (page, id) => {
  if (!(await page.locator('.qui').isVisible())) await page.click('#havb');
  await page.click(`.qui [data-id="${id}"]`);
};
const sansDebord = async page =>
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
const vue = async (page, nom) => {
  await sansDebord(page);
  if (process.env.VUE) await page.screenshot({path: `${process.env.VUE}/${nom}.png`, fullPage: true});
};
const kid = async (page, i) => (await lire(page)).kids[i];

for (const lang of ['fr', 'ar'])
  for (const [largeur, hauteur] of [
    [390, 844],
    [1024, 768],
  ])
    test(`déclarer, « Pas encore », redemander, confirmer, fêter (${lang}, ${largeur})`, async ({page}) => {
      const t = T[lang],
        n = `${lang}-${largeur}`;
      const erreurs = await ouvrir(page, deux(lang));
      await page.setViewportSize({width: largeur, height: hauteur});
      await choisir(page, 'k2');
      const mission = page.locator('#pan-h');
      await expect(mission).not.toContainText(t.interdit);
      await expect(mission.locator('[data-act="recite"]')).toHaveText(t.bouton);
      await vue(page, `1-avant-${n}`);
      await mission.locator('[data-act="recite"]').click();
      await expect(mission).toContainText(t.attente);
      await expect(mission).toContainText(t.declare);
      await expect(page.locator('#demande')).toBeHidden(); // déjà dit dans la mission
      await expect(page.locator('#focus')).toBeEmpty();
      await vue(page, `2-attente-${n}`);

      await espaceParent(page, '');
      const carte = page.locator('#attend');
      await expect(carte.locator('h3')).toHaveText(['Enfant B']);
      await expect(carte.locator('.cnt')).toHaveText('1');
      await expect(carte.locator('.preq')).toContainText(t.ligne);
      await expect(carte.locator('.preq small')).toHaveText(t.detail);
      await expect(carte.locator('.pbt button')).toHaveText(t.boutons);
      await vue(page, `3-parent-${n}`);
      await carte.locator('[data-act="rec-non"]').click();
      await expect(carte).toBeEmpty();

      await page.click('#rendre');
      await choisir(page, 'k2');
      await expect(mission).toContainText(t.presque);
      await vue(page, `4-pas-encore-${n}`);
      await mission.locator('[data-act="recite"]').click();
      await expect(mission).toContainText(t.attente);

      await espaceParent(page, 'plans');
      await expect(page.locator('#pnav [data-v="plans"] .cnt')).toHaveText('1');
      await expect(page.locator('#c-rec')).toHaveCount(0);
      await vue(page, `5-rubrique-${n}`);
      await page.click('#c-pcreq [data-act="rec-conf"]');
      await expect(page.locator('#sheet')).toBeHidden(); // le jour même, sans autre question ni fête
      await expect(page.locator('[data-act="rec-undo"]')).toBeVisible();
      await expect.poll(async () => (await kid(page, 1)).rec).toMatchObject({d: AUJOURDHUI, n: 59, s: 0});

      await page.click('#rendre');
      await choisir(page, 'k1');
      await page.waitForTimeout(600);
      await expect(page.locator('#sheet')).toBeHidden(); // la fête n'est pas pour lui
      await choisir(page, 'k2');
      await expect(page.locator('#shc h2')).toContainText(t.fete);
      await expect(page.locator('#shc .celb')).not.toHaveCount(0); // la couronne arrive avec la fête
      await vue(page, `6-fete-${n}`);
      await page.click('#shc [data-act="see-cert"]');
      await expect(page.locator('#cert')).toBeVisible();
      await expect.poll(async () => (await kid(page, 1)).dem).toBeUndefined();
      await page.reload();
      await choisir(page, 'k2');
      await page.waitForTimeout(600);
      await expect(page.locator('#sheet')).toBeHidden(); // une seule fois
      expect((await kid(page, 0)).rec).toBeNull();
      expect(erreurs).toEqual([]);
    });

for (const lang of ['fr', 'ar'])
  test(`confirmée le lendemain, le plan fini : mêmes étoiles, sans annulation (${lang})`, async ({page}) => {
    const t = T[lang];
    const erreurs = await ouvrir(page, famille([recitant('k1', 'Enfant A')], {lang, v: 4}));
    const etoiles = page.locator('#hstars');
    await page.click('[data-act="recite"]');
    const avant = Number(await etoiles.textContent());
    await page.clock.setFixedTime(midi(jour(25)));
    await page.reload();
    await expect(page.locator('#demande')).toContainText(t.attente); // la mission est celle d'un plan fini
    await vue(page, `7-lendemain-${lang}`);
    await espaceParent(page, '');
    await expect(page.locator('#attend .preq small')).toHaveText(t.hier);
    await page.click('#attend [data-act="rec-conf"]');
    await expect(page.locator('#shc')).toContainText(t.definitif);
    await vue(page, `8-definitif-${lang}`);
    await page.click('#shc [data-act="close"]');
    expect((await kid(page, 0)).rec).toBeNull();
    await page.click('#attend [data-act="rec-conf"]');
    await page.click('#shc [data-act="rec-conf-ok"]');
    await expect(page.locator('#attend')).toBeEmpty();
    await expect.poll(async () => (await kid(page, 0)).rec).toMatchObject({d: AUJOURDHUI, n: 59});
    await page.click('#rendre');
    await expect(page.locator('#shc h2')).toContainText(t.fete);
    await fermer(page);
    await expect(etoiles).toHaveText(String(avant + 12)); // la récitation, et la fleur du jour déclaré
    expect(erreurs).toEqual([]);
  });

test('« Pas encore » quand le plan est fini : l’enfant redemande depuis ses missions', async ({page}) => {
  await ouvrir(page, famille([recitant('k1', 'Enfant A')], {v: 4}));
  await page.click('[data-act="recite"]');
  await page.clock.setFixedTime(midi(jour(25)));
  await page.reload();
  await espaceParent(page, '');
  await page.click('#attend [data-act="rec-non"]');
  await page.click('#rendre');
  const carte = page.locator('#demande');
  await expect(carte).toContainText(T.fr.presque);
  await vue(page, '9-redemander-fr-390');
  await carte.locator('[data-act="recite"]').click();
  await expect(carte).toContainText(T.fr.attente);
  await carte.locator('[data-act="recite-non"]').click(); // et il peut annuler
  await expect(carte).toBeHidden();
  await expect.poll(async () => (await kid(page, 0)).dem).toBeUndefined();
});

test('il reste des versets : l’enfant déclare quand même, et note encore ses versets', async ({page}) => {
  await ouvrir(page, famille([recitant('k1', 'Enfant A', {versets: 5})], {v: 4}));
  await expect(page.locator('#pan-h [data-act="h-other"]')).toBeVisible();
  await page.click('#pan-h [data-act="recite"]');
  await expect(page.locator('#pan-h')).toContainText(T.fr.attente);
  await expect(page.locator('#pan-h [data-act="h-other"]')).toBeVisible();
});

test('le parent valide sans déclaration, puis annule le jour même', async ({page}) => {
  await ouvrir(page, famille([recitant('k1', 'Enfant A')], {v: 4}));
  await espaceParent(page, 'plans');
  await page.click('[data-act="rec-ok"]');
  await expect(page.locator('#c-rec .okm')).toBeVisible();
  await page.click('[data-act="rec-undo"]');
  await expect.poll(async () => (await kid(page, 0)).rec).toBeNull();
  await page.click('#rendre');
  await page.waitForTimeout(600);
  await expect(page.locator('#sheet')).toBeHidden(); // rien à fêter
});
