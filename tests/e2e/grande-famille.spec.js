// Les groupes de familles, sur le téléphone du parent : code, demande, accord, enfants partagés. Les droits sont vérifiés dans
// supabase/tests/plusieurs-groupes.test.sql.
import {ouvrir} from '../support/app.js';
import {connecter, enfants, ligne, serveurParent} from '../support/serveur-parent.js';
import {expect, test} from '../support/test.js';

const CODE = 'ABCDEFGHJKMN2345';
const seule = noms => ({enfants: noms.map((nom, i) => ({gid: `GIDTEST000k${i + 1}`, nom})), groupes: []});
/* Un groupe où la famille est acceptée. */
const groupe = (id, nom, plus = {}) => ({
  id,
  nom,
  etat: 'membre',
  creatrice: true,
  familles: [],
  demandes: [],
  partages: [],
  ...plus,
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
    const g = gf.groupes.find(x => x.id === corps.p_groupe);
    if (nom === 'creer_code_grande_famille') {
      if (!g)
        gf.groupes.push(
          groupe('g1', corps.p_nom_groupe, {familles: [{id: 'f1', nom: corps.p_nom, moi: true}]}),
        );
      return {donnees: CODE};
    }
    if (nom === 'demander_grande_famille') {
      if (corps.p_code !== CODE) return {refus: 'code refusé'};
      gf.groupes.push(groupe('g2', '', {etat: 'attente', creatrice: false, partages: corps.p_enfants}));
    }
    if (nom === 'repondre_grande_famille') {
      const [d] = g.demandes.splice(0, 1);
      if (corps.p_oui) g.familles.push({id: d.id, nom: d.nom, moi: false});
    }
    if (nom === 'partager_enfant')
      g.partages = corps.p_oui ? [...g.partages, corps.p_gid] : g.partages.filter(x => x !== corps.p_gid);
    if (nom === 'renommer_groupe') g.nom = corps.p_nom;
    if (nom === 'retirer_de_grande_famille') g.familles = g.familles.filter(f => f.id !== corps.p_famille);
    if (nom === 'quitter_grande_famille') gf.groupes = gf.groupes.filter(x => x !== g);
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
    titre: 'Groupes',
    groupe: 'Les cousins',
    neuf: 'Les cousins de Lyon',
    nom: 'Chez nous',
    autre: 'Chez Tata',
    attend: 'Demandes à valider',
    noms: ['Enfant A', 'Enfant B'],
  },
  ar: {
    titre: 'المجموعات',
    groupe: 'أبناء العم',
    neuf: 'أبناء العم والأصدقاء',
    nom: 'بيتنا',
    autre: 'بيت الخالة',
    attend: 'طلبات بانتظار موافقتكم',
    noms: ['سلمى', 'يونس'],
  },
};

for (const [lang, t] of Object.entries(T)) {
  test(`créer un groupe, partager un enfant, accepter puis retirer une famille (${lang})`, async ({page}) => {
    const {etat, erreurs} = await ouvrirPage(page, {lang, noms: t.noms});
    const sansLatin = () =>
      lang === 'ar' ? expect(corps(page)).not.toContainText(/[a-zà-ÿ]{3,}/i, {useInnerText: true}) : null;
    await expect(page.locator('#sf-h')).toHaveText(t.titre);
    await sansLatin();
    await photo(page, `gf-aucune-${lang}`);
    await page.click('[data-act="gf-creer"]');
    await page.click('#shc [data-act="gf-code"]');
    expect(etat.recues).toEqual([]); // le nom manque
    await page.fill('#gf-groupe', t.groupe);
    await page.fill('#gf-nom', t.nom);
    await photo(page, `gf-creer-${lang}`);
    await page.click('#shc [data-act="gf-code"]');
    await expect(page.locator('#gf-lu')).toHaveText('ABCD-EFGH-JKMN-2345');
    expect(await deborde(page)).toBeLessThanOrEqual(0);
    await photo(page, `gf-code-${lang}`);
    await page.click('#shc [data-act="close"]');
    await expect(corps(page)).toContainText(t.groupe);
    await page.click('[data-act="gf-un"]');
    await expect(page.locator('#sf-h')).toHaveText(t.groupe);
    await expect(corps(page)).toContainText(t.nom);

    await page.locator('[data-act="gf-part"]').first().click();
    await expect(page.locator('[data-act="gf-part"]').first()).toHaveAttribute('data-v', '0');
    expect(etat.recues.at(-1)).toEqual([
      'partager_enfant',
      {p_groupe: 'g1', p_gid: 'GIDTEST000k1', p_oui: true},
    ]);
    await sansLatin();

    etat.gf.groupes[0].demandes = [
      {id: 'f2', nom: t.autre, email: 'tata@essai.invalid', le: '2026-12-24T10:00:00Z'},
    ];
    await page.click('#sf-lire');
    await expect(page.locator('#c-gf-demandes')).toContainText('tata@essai.invalid');
    expect(await deborde(page)).toBeLessThanOrEqual(0);
    await photo(page, `gf-demande-${lang}`);
    await page.click('#sf-ret');
    await expect(page.locator('[data-act="gf-un"]')).toContainText(`${t.attend} · 1`);
    await page.click('#sf-ret');
    await expect(page.locator('[data-act="gf-ouvrir"]')).toContainText(`${t.attend} · 1`);
    await photo(page, `gf-accueil-${lang}`);
    await page.click('[data-act="gf-ouvrir"]');
    await page.click('[data-act="gf-un"]');
    await page.click('[data-act="gf-rep"][data-v="1"]');
    await expect(page.locator('#c-gf-demandes')).toHaveCount(0);
    await expect(page.locator('#c-gf')).toContainText(t.autre);
    expect(etat.recues.at(-1)).toEqual([
      'repondre_grande_famille',
      {p_groupe: 'g1', p_famille: 'f2', p_oui: true},
    ]);

    await page.click('[data-act="gf-ret"]');
    await page.click('#shc [data-act="gf-ret-ok"]');
    await expect(page.locator('#c-gf')).not.toContainText(t.autre);
    await page.click('[data-act="gf-nommer"]');
    await page.fill('#gf-groupe', t.neuf);
    await page.click('[data-act="gf-nommer-ok"]');
    await expect(page.locator('#sf-h')).toHaveText(t.neuf);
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
    await photo(page, `gf-liste-attente-${lang}`);
    await page.click('[data-act="gf-un"]');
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
  const g = groupe('g1', piege);
  g.familles = [{id: 'f2', nom: piege, moi: false}];
  g.demandes = [{id: 'f3', nom: piege, email: piege, le: ''}];
  await ouvrirPage(page, {gf: {...seule(['Enfant A']), groupes: [g]}});
  await expect(page.locator('[data-act="gf-un"]')).toContainText(piege);
  await page.click('[data-act="gf-un"]');
  await expect(page.locator('#c-gf')).toContainText(piege);
  await page.click('[data-act="gf-ret"]');
  await expect(page.locator('#shc')).toContainText(piege);
  await expect(page.locator('#sf-body img[src="x"], #shc img[src="x"]')).toHaveCount(0);
});

test('deux groupes : chacun a ses enfants partagés, et quitter l’un garde l’autre', async ({page}) => {
  const gf = {
    ...seule(['Enfant A', 'Enfant B']),
    groupes: [
      groupe('g1', 'Les cousins', {partages: ['GIDTEST000k1']}),
      groupe('g2', 'Les amis', {creatrice: false}),
    ],
  };
  const {etat} = await ouvrirPage(page, {gf});
  await page.click('[data-act="gf-un"][data-id="g2"]');
  await expect(page.locator('[data-act="gf-part"][data-v="0"]')).toHaveCount(0);
  await expect(page.locator('[data-act="gf-nommer"]')).toHaveCount(0); // seule la famille créatrice le nomme
  await page.click('[data-act="gf-quit"]');
  await page.click('#shc [data-act="gf-quit-ok"]');
  await expect(page.locator('#sf-h')).toHaveText('Groupes');
  await expect(page.locator('[data-act="gf-un"]')).toHaveCount(1); // la liste se relit après le départ
  await expect(page.locator('[data-act="gf-un"]')).toContainText('Les cousins');
  expect(etat.recues).toEqual([['quitter_grande_famille', {p_groupe: 'g2'}]]);
});
