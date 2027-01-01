// La liste des malus : une seule pour la famille, modifiable sur le téléphone du parent et sur les tablettes.
import {enfant} from '../fixtures/jeux.js';
import {ouvrir} from '../support/app.js';
import {fauxReglages} from '../support/faux-reglages.js';
import {connecter, ligne, ouvrirEnfant, ouvrirRubrique, serveurParent} from '../support/serveur-parent.js';
import {expect, test} from '../support/test.js';

const enBase = (id, contenu, o) => ({
  enfant_gid: 'FAMILLE',
  genre: 'motif',
  local_id: id,
  contenu: {...contenu, o},
  actif: true,
  version: 1,
  modifie_le: '2026-12-23T09:00:00.000Z',
  modifie_depuis: 'tablette',
});
const PRIERE = {t: 'Prière oubliée', k: 'priere', c: 2};
const RETARD = {t: 'Retard', a: 'تأخر', c: 3};

async function monter(page, lang, lignes) {
  const etat = {
    copies: ['k1', 'k2'].map(k => ligne(enfant(k, `Enfant ${k}`))),
    reglages: fauxReglages('parent', lignes),
  };
  await serveurParent(page, etat);
  const erreurs = await ouvrir(page);
  if (lang === 'ar') await page.locator('label:has([name="ob-lang"][value="ar"])').click();
  await connecter(page);
  await ouvrirEnfant(page);
  return {base: etat.reglages, erreurs};
}
const rangs = page => page.locator('.sfc li');
const mesure = page => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
const photo = (page, nom) =>
  process.env.VUE && page.screenshot({path: `${process.env.VUE}/${nom}.png`, animations: 'disabled'});

const TEXTES = {
  fr: {
    menu: '2 sur 12',
    commune: 'Une seule liste pour tous vos enfants, sur le téléphone et sur les tablettes.',
    valeur: '−3 étoiles',
    ajouter: 'Ajouter un malus',
    supprimer: 'Supprimer « Retard » ?',
    garder: 'Les malus déjà donnés sont gardés.',
    dernier: 'Gardez au moins un malus dans la liste.',
    pleine: '12 malus sur 12. Supprimez-en un pour en ajouter un autre.',
  },
  ar: {
    menu: '2 من 12',
    commune: 'قائمة واحدة لكل أطفالكم، على الهاتف وعلى اللوحات.',
    valeur: 'خصم 3 نجوم',
    ajouter: 'إضافة خصم',
    supprimer: 'حذف «تأخر»؟',
    garder: 'الخصومات السابقة تبقى.',
    dernier: 'أبقوا خصمًا واحدًا على الأقل في القائمة.',
    pleine: '12 من 12 في قائمة الخصومات. احذفوا عنصرًا لإضافة آخر.',
  },
};

for (const [lang, T] of Object.entries(TEXTES)) {
  test(`ajouter, modifier puis supprimer un malus depuis le téléphone (${lang})`, async ({page}) => {
    const {base, erreurs} = await monter(page, lang, [enBase('m1', PRIERE, 0), enBase('m2', RETARD, 1)]);
    await expect(page.locator('[data-act="fa-rub"][data-v="defis"]')).toContainText(T.menu);
    await photo(page, `malus-menu-${lang}`);
    await ouvrirRubrique(page, 'defis');
    await expect(page.locator('.sfc')).toContainText(T.commune);
    await expect(rangs(page).nth(1).locator('b')).toHaveText(T.valeur);
    expect(await mesure(page)).toBe(true);
    await photo(page, `malus-liste-${lang}`);

    await page.getByRole('button', {name: T.ajouter}).click();
    await expect(page.locator('#el-t')).toHaveAttribute('maxlength', '50');
    await page.fill('#el-t', 'Chambre');
    await page.fill('#el-a', 'الغرفة');
    await page.click('[data-act="fa-el-c"][data-v="1"]');
    await photo(page, `malus-feuille-${lang}`);
    await page.click('#el-form button[type=submit]');
    await expect(rangs(page)).toHaveCount(3);
    const {contenu, enfant_gid, genre} = base.lignes.at(-1);
    expect({contenu, enfant_gid, genre}).toEqual({
      contenu: {t: 'Chambre', a: 'الغرفة', c: 3, o: 2},
      enfant_gid: 'FAMILLE',
      genre: 'motif',
    });

    await rangs(page).nth(1).locator('button').click();
    await page.click('[data-act="fa-el-suppr"]');
    await expect(page.locator('#sheet')).toContainText(T.supprimer);
    await expect(page.locator('#sheet')).toContainText(T.garder);
    await page.click('[data-act="fa-el-suppr-ok"]');
    await expect(rangs(page)).toHaveCount(2);
    expect(base.lignes.find(l => l.local_id === 'm2').actif).toBe(false);
    expect(erreurs).toEqual([]);
  });

  test(`le dernier malus ne se supprime pas, et la liste s’arrête à 12 (${lang})`, async ({page}) => {
    const {base} = await monter(page, lang, [enBase('m1', PRIERE, 0)]);
    await ouvrirRubrique(page, 'defis');
    await rangs(page).first().locator('button').click();
    await expect(page.locator('#el-form')).toContainText(T.dernier);
    await expect(page.locator('[data-act="fa-el-suppr"]')).toHaveCount(0);
    await page.click('#sheet [data-act="close"]');
    for (let i = 2; i < 13; i++) base.lignes.push(enBase(`m${i}`, {...RETARD, t: `R${i}`}, i));
    await page.click('#sf-lire');
    await expect(rangs(page)).toHaveCount(12);
    await expect(page.locator('.sfplus')).toBeDisabled();
    await expect(page.locator('.sfc')).toContainText(T.pleine);
    expect(await mesure(page)).toBe(true);
  });
}
