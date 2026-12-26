// La grande famille, sur le téléphone du parent : code, demande, accord, enfants partagés. Les droits sont vérifiés dans
// supabase/tests/grandes-familles.test.sql.
import {expect, test} from '@playwright/test';
import {ouvrir} from '../support/app.js';
import {connecter, enfants, ligne, serveurParent} from '../support/serveur-parent.js';

const CODE = 'ABCDEFGHJKMN2345';
const seule = noms => ({
  etat: 'aucune',
  creatrice: false,
  familles: [],
  demandes: [],
  enfants: noms.map((nom, i) => ({gid: `GIDTEST000k${i + 1}`, nom, partage: false})),
});
const photo = async (page, nom) =>
  process.env.VUE &&
  page.screenshot({path: `${process.env.VUE}/${nom}.png`, animations: 'disabled', fullPage: true});
const deborde = page => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);

/* Ce que la base ferait, pour ce parent. */
function repondeur(etat) {
  etat.recues = [];
  return (nom, corps) => {
    etat.recues.push([nom, corps]);
    const {gf} = etat;
    if (nom === 'creer_code_grande_famille') {
      if (gf.etat === 'aucune')
        Object.assign(gf, {
          etat: 'membre',
          creatrice: true,
          familles: [{id: 'f1', nom: corps.p_nom, moi: true}],
        });
      return {donnees: CODE};
    }
    if (nom === 'demander_grande_famille') {
      if (corps.p_code !== CODE) return {refus: 'code refusé'};
      gf.etat = 'attente';
    }
    if (nom === 'repondre_grande_famille') {
      const [d] = gf.demandes.splice(0, 1);
      if (corps.p_oui) gf.familles.push({id: d.id, nom: d.nom, moi: false});
    }
    if (nom === 'partager_enfant') gf.enfants.find(e => e.gid === corps.p_gid).partage = corps.p_oui;
    if (nom === 'retirer_de_grande_famille') gf.familles = gf.familles.filter(f => f.id !== corps.p_famille);
    if (nom === 'quitter_grande_famille') Object.assign(gf, seule(gf.enfants.map(e => e.nom)));
    return {};
  };
}
async function ouvrirPage(page, {lang = 'fr', noms = ['Enfant A', 'Enfant B'], gf = seule(noms)} = {}) {
  const etat = {copies: enfants(noms).map(k => ligne(k)), gf};
  etat.repondreGf = repondeur(etat);
  await serveurParent(page, etat);
  const erreurs = await ouvrir(page);
  if (lang === 'ar') await page.locator('label:has([name="ob-lang"][value="ar"])').click();
  await connecter(page);
  await page.click('[data-act="gf-ouvrir"]');
  return {etat, erreurs};
}
const corps = page => page.locator('#sf-body');

const T = {
  fr: {
    titre: 'Grande famille',
    nom: 'Les cousins',
    autre: 'Chez Tata',
    attend: 'Demandes à valider',
    noms: ['Enfant A', 'Enfant B'],
  },
  ar: {
    titre: 'العائلة الكبيرة',
    nom: 'أبناء العم',
    autre: 'بيت الخالة',
    attend: 'طلبات بانتظار موافقتكم',
    noms: ['سلمى', 'يونس'],
  },
};

for (const [lang, t] of Object.entries(T)) {
  test(`créer un code, partager un enfant, accepter puis retirer une famille (${lang})`, async ({page}) => {
    const {etat, erreurs} = await ouvrirPage(page, {lang, noms: t.noms});
    const sansLatin = () =>
      lang === 'ar' ? expect(corps(page)).not.toContainText(/[a-zà-ÿ]{3,}/i, {useInnerText: true}) : null;
    await expect(page.locator('#sf-h')).toHaveText(t.titre);
    await sansLatin();
    await photo(page, `gf-aucune-${lang}`);
    await page.click('[data-act="gf-creer"]');
    await page.click('#shc [data-act="gf-code"]');
    expect(etat.recues).toEqual([]); // le nom manque
    await page.fill('#gf-nom', t.nom);
    await page.click('#shc [data-act="gf-code"]');
    await expect(page.locator('#gf-lu')).toHaveText('ABCD-EFGH-JKMN-2345');
    expect(await deborde(page)).toBeLessThanOrEqual(0);
    await photo(page, `gf-code-${lang}`);
    await page.click('#shc [data-act="close"]');
    await expect(corps(page)).toContainText(t.nom);

    await page.locator('[data-act="gf-part"]').first().click();
    await expect(page.locator('[data-act="gf-part"]').first()).toHaveAttribute('data-v', '0');
    expect(etat.recues.at(-1)).toEqual(['partager_enfant', {p_gid: 'GIDTEST000k1', p_oui: true}]);
    await sansLatin();

    etat.gf.demandes = [{id: 'f2', nom: t.autre, email: 'tata@essai.invalid', le: '2026-12-24T10:00:00Z'}];
    await page.click('#sf-lire');
    await expect(page.locator('#c-gf-demandes')).toContainText('tata@essai.invalid');
    expect(await deborde(page)).toBeLessThanOrEqual(0);
    await photo(page, `gf-demande-${lang}`);
    await page.click('#sf-ret');
    await expect(page.locator('[data-act="gf-ouvrir"]')).toContainText(`${t.attend} · 1`);
    await photo(page, `gf-accueil-${lang}`);
    await page.click('[data-act="gf-ouvrir"]');
    await page.click('[data-act="gf-rep"][data-v="1"]');
    await expect(page.locator('#c-gf-demandes')).toHaveCount(0);
    await expect(page.locator('#c-gf')).toContainText(t.autre);
    expect(etat.recues.at(-1)).toEqual(['repondre_grande_famille', {p_famille: 'f2', p_oui: true}]);

    await page.click('[data-act="gf-ret"]');
    await page.click('#shc [data-act="gf-ret-ok"]');
    await expect(page.locator('#c-gf')).not.toContainText(t.autre);
    expect(erreurs).toEqual([]);
  });

  test(`entrer avec un code, attendre, puis annuler (${lang})`, async ({page}) => {
    const {etat, erreurs} = await ouvrirPage(page, {lang, noms: t.noms});
    await page.click('[data-act="gf-entrer"]');
    await expect(page.locator('[name="gf-k"]:checked')).toHaveCount(0); // rien n'est partagé sans un choix
    await photo(page, `gf-entrer-${lang}`);
    expect(await deborde(page)).toBeLessThanOrEqual(0);
    await page.fill('#gf-lecode', 'abcd-efgh-jkmn-9999');
    await page.fill('#gf-nom', t.nom);
    await page.locator('#shc label:has([name="gf-k"])').first().click();
    await page.click('[data-act="gf-entrer-ok"]');
    await expect(page.locator('#toast')).toContainText(lang === 'fr' ? 'Code refusé' : 'رُفض الرمز');
    await expect(page.locator('#gf-nom')).toHaveValue(t.nom); // la saisie reste
    await page.fill('#gf-lecode', 'abcd-efgh-jkmn-2345');
    await page.click('[data-act="gf-entrer-ok"]');
    await expect(page.locator('#sheet')).toBeHidden();
    expect(etat.recues.at(-1)).toEqual([
      'demander_grande_famille',
      {p_code: CODE, p_nom: t.nom, p_enfants: ['GIDTEST000k1']},
    ]);
    await expect(corps(page)).toContainText(lang === 'fr' ? 'Demande envoyée' : 'تم إرسال الطلب');
    await photo(page, `gf-attente-${lang}`);
    await page.click('[data-act="gf-quit"]');
    await page.click('#shc [data-act="gf-quit-ok"]');
    await expect(page.locator('[data-act="gf-creer"]')).toBeVisible();
    expect(erreurs).toEqual([]);
  });
}

test('sur grand écran, la page reste à côté de la liste', async ({page}) => {
  await ouvrirPage(page);
  await page.setViewportSize({width: 1200, height: 900});
  await expect(page.locator('[data-act="gf-ouvrir"]')).toHaveAttribute('aria-current', 'page');
  await expect(page.locator('[data-act="gf-creer"]')).toBeVisible();
});

test('une base sans la grande famille : le suivi marche, sans ce bouton', async ({page}) => {
  await serveurParent(page, {copies: enfants().map(k => ligne(k))});
  await ouvrir(page);
  await connecter(page);
  await expect(page.locator('#sf-body .sfk')).toHaveCount(2);
  await expect(page.locator('[data-act="gf-ouvrir"]')).toHaveCount(0);
});

test('le nom d’une autre famille ne peut pas injecter de code', async ({page}) => {
  const piege = '<img src=x onerror=alert(1)>';
  const gf = {...seule(['Enfant A']), etat: 'membre', creatrice: true};
  gf.familles = [{id: 'f2', nom: piege, moi: false}];
  gf.demandes = [{id: 'f3', nom: piege, email: piege, le: ''}];
  await ouvrirPage(page, {gf});
  await expect(page.locator('#c-gf')).toContainText(piege);
  await page.click('[data-act="gf-ret"]');
  await expect(page.locator('#shc')).toContainText(piege);
  await expect(page.locator('#sf-body img[src="x"], #shc img[src="x"]')).toHaveCount(0);
});
