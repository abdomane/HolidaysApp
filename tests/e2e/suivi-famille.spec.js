// Le téléphone du parent : « Moi, le parent » au premier lancement, connexion, puis suivi en lecture seule.
import {enfant, famille} from '../fixtures/jeux.js';
import {creerProfil, espaceParent, ouvrir, rubrique} from '../support/app.js';
import {
  ENVOI,
  PARENT,
  accord,
  connecter,
  enfants,
  ligne,
  ouvrirCompte,
  ouvrirMonCompte,
  ouvrirEnfant,
  ouvrirRubrique,
  serveurParent,
} from '../support/serveur-parent.js';
import {fichierPublie} from '../support/publie.js';
import {expect, test} from '../support/test.js';

const copies = noms => enfants(noms).map(k => ligne(k));
/* L'accueil : une ligne par enfant. La fiche : l'enfant ouvert. */
const cartes = page => page.locator('#sf-body .sfk, #sf-body .sfx');
const fiche = page => page.locator('#sf-body .sf').first();
const connecterEtOuvrir = async page => {
  await connecter(page);
  await ouvrirEnfant(page);
};
const deborde = page => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);

// des fonctions de la base qui ne font que lire, même appelées en POST
const LECTURES = ['mes_groupes', 'mes_defis', 'mes_invitations', 'mes_parents'];

test('le parent se connecte et voit ses enfants, sans rien écrire', async ({page}) => {
  const recues = await serveurParent(page, {copies: copies()});
  const erreurs = await ouvrir(page);
  await connecter(page);
  await expect(cartes(page)).toHaveCount(2);
  await expect(cartes(page).first()).toHaveCSS('background-color', 'rgb(255, 255, 255)'); // une carte, pas un bouton gris
  await expect(page.locator('#sf-h')).toHaveText('Vos enfants');
  await expect(page.locator('#sf-s')).toHaveText('À jour · à l’instant');
  await expect(cartes(page).first()).toHaveText(
    /Enfant A.*étoiles.*16 pièces d’or.*Attend votre réponse · 4/s,
  );
  await expect(cartes(page).nth(1)).toHaveText(/Enfant B.*Tablette reliée/s);
  expect(await deborde(page)).toBeLessThanOrEqual(0);
  await ouvrirEnfant(page);
  await expect(page.locator('#sf-h')).toHaveText('Enfant A');
  const a = fiche(page);
  await expect(a.locator('.sfe')).toHaveText(/Tablette reliée.*jeu\.\s24\sdéc\.,\s11:30/);
  await expect(a.locator('.sfa li')).toHaveText([
    /Habitude.*Faire mon lit.*\+1 pièce d’or/,
    /Bonne action.*Aider à table.*\+3 pièces d’or/,
    /Conversion.*8 pièces d’or.*\+2 étoiles/,
    /Récompense.*Choisir le film.*6 étoiles/,
  ]);
  expect(await deborde(page)).toBeLessThanOrEqual(0);
  await ouvrirRubrique(page, 'jour');
  await expect(page.locator('#sf-h')).toHaveText('Aujourd’hui');
  await expect(a.locator('.sfl').first().locator('li.fait')).toHaveCount(3);
  await expect(a.locator('.sfp')).toContainText('Vacances de Noël');
  await expect(a.locator('.sfp')).toContainText('jour 6 sur 16');
  await expect(page.locator('.tabs')).toBeHidden();
  expect(await deborde(page)).toBeLessThanOrEqual(0);
  await page.click('#sf-ret');
  await page.click('#sf-ret');
  await ouvrirEnfant(page, 1);
  await expect(page.locator('#sf-h')).toHaveText('Enfant B');
  await expect(page.locator('#sf-body .sfa')).toHaveCount(0);

  // rien d'autre que la connexion n'est envoyé, et les données des enfants ne restent pas sur le téléphone
  expect(recues.filter(r => r.methode !== 'GET' && !LECTURES.includes(r.table)).map(r => r.table)).toEqual([
    'token',
  ]);
  const garde = await page.evaluate(() => JSON.stringify(localStorage));
  expect(garde).not.toContain('Enfant A');
  expect(garde).not.toContain(PARENT.motDePasse);
  expect(erreurs).toEqual([]);
});

test('en arabe : textes, noms et sens de lecture', async ({page}) => {
  await serveurParent(page, {copies: copies(['سلمى', 'يونس'])});
  await ouvrir(page);
  await page.locator('label:has([name="ob-lang"][value="ar"])').click();
  await expect(page.locator('[data-act="fa-ouvrir"]')).toContainText('لي أنا، ولي الأمر');
  await connecter(page);
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.locator('#v-suivi h1')).toHaveText('أطفالكم');
  await expect(cartes(page).first()).toHaveText(/سلمى.*بانتظار ردّكم · 4/s);
  await expect(page.locator('#sf-body')).not.toContainText(/[a-zà-ÿ]{3,}/i);
  await ouvrirEnfant(page);
  await expect(page.locator('#v-suivi h1')).toHaveText('سلمى');
  await expect(page.locator('#sf-body')).not.toContainText(/[a-zà-ÿ]{3,}/i);
  const a = fiche(page);
  await expect(a.locator('.sfa li').first()).toHaveText(/عادة.*ترتيب سريري/);
  await expect(a.locator('.sfa li').nth(1)).toContainText('المساعدة في المائدة');
  await ouvrirRubrique(page, 'jour');
  await expect(a.locator('.sfp')).toContainText('عطلة الشتاء');
  await expect(a).not.toContainText(/Tablette|Missions|Habitude|Plan/);
  expect(await deborde(page)).toBeLessThanOrEqual(0);

  await page.click('#sf-ret');
  await page.click('#sf-ret');
  await page.getByRole('button', {name: 'Français'}).click();
  await expect(page.locator('#v-suivi h1')).toHaveText('Vos enfants');
  await ouvrirEnfant(page);
  await expect(a.locator('.sfe')).toContainText('Tablette reliée');
});

test('le téléphone reste connecté au rechargement, puis se déconnecte', async ({page}) => {
  await serveurParent(page, {copies: copies()});
  await ouvrir(page);
  await connecter(page);
  await expect(cartes(page)).toHaveCount(2);
  await page.reload();
  await expect(cartes(page)).toHaveCount(2);
  await ouvrirMonCompte(page);
  await page.click('[data-act="fa-quit"]');
  await page.click('[data-act="fa-quit-ok"]');
  await expect(page.locator('#accueil')).toBeVisible();
  await expect(page.locator('#v-suivi')).toBeHidden();
  await page.reload();
  await expect(page.locator('#accueil')).toBeVisible();
});

test('mauvais mot de passe : un message, l’adresse est gardée, et on peut revenir', async ({page}) => {
  await serveurParent(page, {copies: [], jetons: 400});
  await ouvrir(page);
  await connecter(page);
  await expect(page.locator('#fa-form [role=alert]')).toHaveText('Adresse ou mot de passe incorrect.');
  await expect(page.locator('#fa-mail')).toHaveValue(PARENT.email);
  await expect(page.locator('#fa-mdp')).toHaveValue('');
  await page.click('[data-act="fa-retour"]');
  await expect(page.locator('#accueil')).toBeVisible();
  await expect(page.locator('#v-suivi')).toBeHidden();
});

test('coupure de réseau : les dernières données restent affichées', async ({page}) => {
  const etat = {copies: copies()};
  await serveurParent(page, etat);
  await ouvrir(page);
  await connecter(page);
  await expect(cartes(page)).toHaveCount(2);
  etat.panne = 'reseau';
  await page.click('#sf-lire');
  await expect(page.locator('#sf-body [role=alert]')).toContainText('Pas de connexion');
  await expect(page.locator('#sf-s')).toHaveText('Dernière lecture à l’instant');
  await expect(cartes(page)).toHaveCount(2);
  etat.panne = null;
  await page.getByRole('button', {name: 'Réessayer'}).click();
  await expect(page.locator('#sf-body [role=alert]')).toHaveCount(0);
  await expect(page.locator('#sf-s')).toHaveText('À jour · à l’instant');
});

test('envoi ancien, tablette retirée, copie trop récente, aucun enfant', async ({page}) => {
  const [a, b] = copies();
  const etat = {
    copies: [
      {...a, maj_le: '2026-12-21T10:30:00+00:00'},
      {...b, version_format: 99},
    ],
    relies: [b.enfant_gid],
  };
  await serveurParent(page, etat);
  await ouvrir(page);
  await connecter(page);
  await expect(cartes(page).first().locator('.vieux')).toHaveText('Tablette retirée');
  await expect(cartes(page).first()).not.toContainText('Attend votre réponse');
  await expect(cartes(page).nth(1).locator('.warn')).toContainText('version plus récente');
  Object.assign(etat, {copies: [], relies: [], tablettes: []});
  await page.click('#sf-lire');
  await expect(page.locator('#sf-body .vide')).toContainText('Aucune tablette');
});

const SANS_ACCORD = {consentement_version: null, consentement_le: null};
const ecrits = recues =>
  recues.filter(r => r.methode !== 'GET' && ![...LECTURES, 'token'].includes(r.table)).map(r => r.table);

test('première connexion : rien avant l’accord, et la case n’est jamais cochée d’avance', async ({page}) => {
  const etat = {copies: copies(), accord: accord(SANS_ACCORD)};
  const recues = await serveurParent(page, etat);
  const erreurs = await ouvrir(page);
  await connecter(page);
  const texte = page.locator('#c-accord');
  await expect(texte).toContainText('convictions religieuses');
  await expect(texte).toContainText('Francfort');
  await expect(cartes(page)).toHaveCount(0);
  await expect(page.locator('#c-tab')).toHaveCount(0);
  await expect(page.locator('#fa-coche')).not.toBeChecked();
  expect(await deborde(page)).toBeLessThanOrEqual(0);

  // sans la case, le bouton explique ce qui manque et n'envoie rien
  await page.click('[data-act="fa-accord"]');
  await expect(page.locator('#toast')).toContainText('Cochez la case');
  expect(ecrits(recues)).toEqual([]);

  // une relecture automatique ne décoche pas la case
  await page.check('#fa-coche');
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect(page.locator('#fa-coche')).toBeChecked();
  await page.click('[data-act="fa-accord"]');
  await expect(cartes(page)).toHaveCount(2);
  await expect(texte).toHaveCount(0);
  expect(ecrits(recues)).toEqual(['donner_accord']);
  await ouvrirCompte(page);
  await expect(page.locator('#c-votre-accord')).toContainText('24 déc.');
  expect(erreurs).toEqual([]);
});

test('refuser : le téléphone est déconnecté et rien n’est envoyé', async ({page}) => {
  const recues = await serveurParent(page, {copies: copies(), accord: accord(SANS_ACCORD)});
  await ouvrir(page);
  await connecter(page);
  await page.click('[data-act="fa-refus"]');
  await expect(page.locator('#accueil')).toBeVisible();
  await expect(page.locator('#toast')).toContainText('Rien n’est envoyé');
  // la déconnexion part juste après l'affichage : on l'attend
  await expect.poll(() => ecrits(recues)).toEqual(['logout']);
});

test('demander le retrait : une confirmation, puis plus aucune donnée, et on peut changer d’avis', async ({
  page,
}) => {
  const etat = {copies: copies()};
  const recues = await serveurParent(page, etat);
  await ouvrir(page);
  await connecter(page);
  await expect(cartes(page)).toHaveCount(2);
  await ouvrirCompte(page);
  await page.click('[data-act="fa-oubli"]');
  await expect(page.locator('#shc')).toContainText('s’arrête tout de suite');
  expect(ecrits(recues)).toEqual([]);
  await page.click('[data-act="fa-oubli-ok"]');
  await expect(page.locator('#c-accord')).toContainText(/demande de retrait.*24\sdéc\./);
  await expect(cartes(page)).toHaveCount(0);
  await expect(page.locator('#fa-coche')).not.toBeChecked();
  await page.check('#fa-coche');
  await page.click('[data-act="fa-accord"]');
  await expect(page.locator('#c-tab')).toBeVisible();
  await expect(tablettes(page)).toHaveCount(0);
  expect(ecrits(recues)).toEqual(['demander_retrait', 'donner_accord']);
});

test('un nouveau texte : le parent le relit, et le refuser propose le retrait', async ({page}) => {
  const recues = await serveurParent(page, {
    copies: copies(),
    accord: accord({consentement_version: 'essai'}),
  });
  await ouvrir(page);
  await connecter(page);
  await expect(page.locator('#c-accord')).toContainText('Ce texte a changé');
  await page.click('[data-act="fa-refus"]');
  await page.click('[data-act="fa-oubli-ok"]');
  await expect(page.locator('#c-accord')).toContainText('demande de retrait');
  expect(ecrits(recues)).toEqual(['demander_retrait']);
});

/* Le nouvel accord couvre deux usages à venir (docs/conception-nouvelle-tablette.md) : il les annonce comme prévus. */
for (const [lang, change, rassure, reprise, totaux, prevu] of [
  [
    'fr',
    'Ce texte a changé',
    'vos tablettes continuent comme avant',
    'retrouver un enfant sur une nouvelle tablette',
    'totaux sans nom',
    'pas encore disponible',
  ],
  [
    'ar',
    'تغيّر هذا النص',
    'تواصل لوحاتكم العمل كما كانت',
    'استعادة بيانات طفل على لوحة جديدة',
    'مجاميع بلا أسماء',
    'غير متاح بعد',
  ],
])
  test(`ancien accord : ce qui change est dit, rien n’est perdu, et accepter rend les enfants (${lang})`, async ({
    page,
  }) => {
    const noms = lang === 'ar' ? ['سلمى', 'يونس'] : ['Enfant A', 'Enfant B'];
    const recues = await serveurParent(page, {
      copies: copies(noms),
      accord: accord({consentement_version: '2027-01-d'}),
    });
    const erreurs = await ouvrir(page);
    if (lang === 'ar') await page.locator('label:has([name="ob-lang"][value="ar"])').click();
    await connecter(page);
    const texte = page.locator('#c-accord');
    await expect(texte.locator('.warn')).toContainText(change);
    await expect(texte.locator('.warn')).toContainText(rassure);
    for (const mots of [reprise, totaux, prevu]) await expect(texte.locator('ul')).toContainText(mots);
    /* ce qui part, et ce que voient les familles d'un groupe */
    const [envoye, vu] = [0, 4].map(i => texte.locator('ul li').nth(i));
    for (const mots of lang === 'ar' ? ['بنت أو ولد', 'المظهر'] : ['fille ou garçon', 'le thème'])
      for (const point of [envoye, vu]) await expect(point).toContainText(mots);
    await expect(envoye).toContainText(lang === 'ar' ? 'تاريخ آخر إرسال' : 'dernier envoi');
    await expect(vu).toContainText(lang === 'ar' ? 'بريدكم الإلكتروني' : 'adresse e-mail');
    await expect(cartes(page)).toHaveCount(0);
    if (lang === 'ar') await expect(texte).not.toContainText(/\b(?!Supabase)[A-Za-zÀ-ÿ]{3,}/);
    expect(await deborde(page)).toBeLessThanOrEqual(0);
    if (process.env.VUE)
      await page.screenshot({path: `${process.env.VUE}/accord-${lang}.png`, fullPage: true});
    expect(ecrits(recues)).toEqual([]); // lire le nouveau texte ne retire rien
    await page.check('#fa-coche');
    await page.click('[data-act="fa-accord"]');
    await expect(cartes(page)).toHaveCount(2);
    expect(ecrits(recues)).toEqual(['donner_accord']);
    expect(erreurs).toEqual([]);
  });

test('sans réseau : l’accord et le retrait ne sont pas annoncés comme faits', async ({page}) => {
  const etat = {copies: copies(), accord: accord(SANS_ACCORD)};
  await serveurParent(page, etat);
  await ouvrir(page);
  await connecter(page);
  await page.check('#fa-coche');
  etat.panne = 'reseau';
  await page.click('[data-act="fa-accord"]');
  await expect(page.locator('#toast')).toContainText('Pas de connexion');
  await expect(page.locator('#fa-coche')).toBeChecked();
  await expect(page.locator('[data-act="fa-accord"]')).toBeEnabled();
});

for (const [lang, noms, bouton, titre, garde, fait] of [
  [
    'fr',
    ['Enfant A', 'Enfant B'],
    'Supprimer ses données en ligne',
    'Supprimer les données en ligne : Enfant A ?',
    'Sa tablette garde tout',
    'Données en ligne supprimées',
  ],
  [
    'ar',
    ['سلمى', 'يونس'],
    'حذف بيانات الطفل من الإنترنت',
    'حذف البيانات من الإنترنت: سلمى؟',
    'تحتفظ اللوحة بكل شيء',
    'تم حذف البيانات من الإنترنت',
  ],
])
  test(`supprimer les données en ligne d’un seul enfant (${lang})`, async ({page}) => {
    const etat = {copies: copies(noms)};
    const recues = await serveurParent(page, etat);
    const effacements = () => recues.filter(r => r.table === 'effacer_enfant').length;
    const erreurs = await ouvrir(page);
    if (lang === 'ar') await page.locator('label:has([name="ob-lang"][value="ar"])').click();
    await connecterEtOuvrir(page);
    await page.getByRole('button', {name: bouton}).click();
    await expect(page.locator('#shc h2')).toHaveText(titre);
    await expect(page.locator('#shc')).toContainText(garde);
    if (lang === 'ar') await expect(page.locator('#shc')).not.toContainText(/[a-zÀ-ÿ]{3,}/);
    expect(await deborde(page)).toBeLessThanOrEqual(0);
    await page.locator('#shc [data-act="close"]').click();
    expect(effacements()).toBe(0);
    // sans réseau : rien n'est annoncé, l'enfant reste
    etat.panne = 'reseau';
    await page.click('[data-act="fa-effacer"]');
    await page.click('[data-act="fa-effacer-ok"]');
    await expect(page.locator('#sf-h')).toHaveText(noms[0]);
    await expect(page.locator('#toast')).not.toContainText(fait);
    etat.panne = '';
    await page.click('[data-act="fa-effacer"]');
    await page.click('[data-act="fa-effacer-ok"]');
    await expect(page.locator('#toast')).toContainText(fait);
    await expect(cartes(page)).toHaveText([new RegExp(noms[1])]);
    expect(etat.tablettes[0].enfants).toEqual(['GIDTEST000k2']);
    await page.reload();
    await expect(cartes(page)).toHaveText([new RegExp(noms[1])]);
    expect(erreurs).toEqual([]);
  });

test('tablette retirée : la suppression prévient qu’il peut ne rien rester', async ({page}) => {
  await serveurParent(page, {copies: copies(), relies: ['GIDTEST000k2'], tablettes: []});
  await ouvrir(page);
  await connecter(page);
  await cartes(page).filter({hasText: 'Enfant A'}).click();
  await page.click('[data-act="fa-effacer"]');
  await expect(page.locator('#shc')).toContainText('il ne restera rien');
  await expect(page.locator('#shc')).not.toContainText('garde tout');
});

test('l’accord et le retrait en arabe', async ({page}) => {
  await serveurParent(page, {copies: copies(['سلمى', 'يونس']), accord: accord(SANS_ACCORD)});
  await ouvrir(page);
  await page.locator('label:has([name="ob-lang"][value="ar"])').click();
  await connecter(page);
  const texte = page.locator('#c-accord');
  await expect(texte.locator('h2')).toHaveText('موافقتكم');
  await expect(texte).toContainText('المعتقدات الدينية');
  await expect(texte).not.toContainText(/\b(?!Supabase)[A-Za-zÀ-ÿ]{3,}/);
  expect(await deborde(page)).toBeLessThanOrEqual(0);
  await page.check('#fa-coche');
  await page.click('[data-act="fa-accord"]');
  await ouvrirCompte(page);
  await expect(page.locator('#c-votre-accord')).toContainText('طلب سحب الموافقة');
  await page.click('[data-act="fa-oubli"]');
  await expect(page.locator('#shc')).not.toContainText(/[a-zÀ-ÿ]{3,}/);
  await page.click('[data-act="fa-oubli-ok"]');
  await expect(texte).toContainText('طلب');
});

const tablettes = page => page.locator('#c-tab li');

test('relier une tablette : le code, puis la tablette apparaît dans la liste', async ({page}) => {
  const etat = {copies: [], relies: []};
  const recues = await serveurParent(page, etat);
  const erreurs = await ouvrir(page);
  await connecter(page);
  await expect(page.locator('#sf-body .vide')).toBeVisible();
  await page.click('[data-act="fa-code"]');
  await expect(page.locator('#fa-lecode')).toHaveText('ABCD-EFGH-2345');
  await expect(page.locator('#fa-lecode')).toHaveAttribute('dir', 'ltr');
  await expect(page.locator('#shc')).toContainText('Valable jusqu’à 12:10, une seule fois.');
  expect(recues.filter(r => r.table === 'creer_code').map(r => r.methode)).toEqual(['POST']);
  // le code ne reste nulle part sur le téléphone
  expect(await page.evaluate(() => JSON.stringify({...localStorage}))).not.toContain('ABCDEFGH2345');

  const [a] = copies();
  etat.tablettes = [{id: 'ap7', relie_le: ENVOI, vu_le: null, enfants: [a.enfant_gid]}];
  await page.locator('#shc [data-act="close"]').click();
  await ouvrirCompte(page);
  await expect(tablettes(page)).toHaveText([/Premier envoi attendu/]);
  etat.copies = [a];
  etat.tablettes[0].vu_le = ENVOI;
  await page.click('#sf-lire');
  await expect(tablettes(page)).toHaveText([/Enfant A.*Dernier envoi.*jeu\.\s24\sdéc\.,\s11:30/]);
  expect(erreurs).toEqual([]);
});

test('retirer une tablette : une confirmation, puis elle seule disparaît', async ({page}) => {
  const [a, b] = copies();
  const etat = {
    copies: [a, b],
    tablettes: [
      {id: 'ap1', relie_le: ENVOI, vu_le: ENVOI, enfants: [a.enfant_gid]},
      {id: 'ap2', relie_le: ENVOI, vu_le: ENVOI, enfants: [b.enfant_gid]},
    ],
  };
  const recues = await serveurParent(page, etat);
  await ouvrir(page);
  await connecter(page);
  await ouvrirCompte(page);
  await expect(tablettes(page)).toHaveCount(2);
  await tablettes(page).first().locator('[data-act="fa-ret"]').click();
  await expect(page.locator('#shc')).toContainText('Enfant A');
  expect(recues.filter(r => r.methode === 'PATCH')).toEqual([]);
  // une lecture partie avant le retrait revient après lui, avec l'ancienne liste
  const avant = structuredClone(etat.tablettes);
  let laisser;
  const retenue = new Promise(ok => (laisser = ok));
  const ancienne = async route => {
    await page.unroute('**/rest/v1/appareils?select*', ancienne);
    await retenue;
    await route.fulfill({headers: {'access-control-allow-origin': '*'}, json: avant});
  };
  await page.route('**/rest/v1/appareils?select*', ancienne);
  await page.evaluate(() => document.querySelector('#sf-lire').click());
  await page.click('[data-act="fa-ret-ok"]');
  await expect(page.locator('#toast')).toContainText('Tablette retirée');
  laisser();
  await expect(tablettes(page)).toHaveText([/Enfant B/]);
  await page.click('#sf-ret');
  await expect(cartes(page).filter({hasText: 'Enfant A'})).toContainText('Tablette retirée');
  expect(etat.tablettes.map(t => t.id)).toEqual(['ap2']);
});

test('sans réseau : ni code affiché ni tablette retirée, et un message', async ({page}) => {
  const etat = {copies: copies()};
  await serveurParent(page, etat);
  await ouvrir(page);
  await connecter(page);
  await ouvrirCompte(page);
  await expect(tablettes(page)).toHaveCount(1);
  etat.panne = 'reseau';
  await page.click('[data-act="fa-code"]');
  await expect(page.locator('#toast')).toContainText('Pas de connexion');
  await expect(page.locator('#fa-lecode')).toHaveCount(0);
  await expect(page.locator('[data-act="fa-code"]')).toBeEnabled();
  await page.click('[data-act="fa-ret"]');
  await page.click('[data-act="fa-ret-ok"]');
  await expect(page.locator('#toast')).toContainText('Pas de connexion');
  await expect(tablettes(page)).toHaveCount(1);
});

test('le code et les tablettes en arabe', async ({page}) => {
  await serveurParent(page, {copies: copies(['سلمى', 'يونس'])});
  await ouvrir(page);
  await page.locator('label:has([name="ob-lang"][value="ar"])').click();
  await connecter(page);
  await ouvrirCompte(page);
  await expect(tablettes(page)).toHaveText([/سلمى، يونس.*آخر إرسال/]);
  await expect(page.locator('#c-tab')).not.toContainText(/Tablette|Relier|Retirer/);
  await page.click('[data-act="fa-code"]');
  await expect(page.locator('#sht')).toHaveText('ربط لوحة');
  await expect(page.locator('#fa-lecode')).toHaveText('ABCD-EFGH-2345');
  await expect(page.locator('#fa-lecode')).toHaveAttribute('dir', 'ltr');
  await expect(page.locator('#shc')).not.toContainText(/Valable|tablette/);
  expect(await deborde(page)).toBeLessThanOrEqual(0);
});

test('le contenu d’une copie est toujours affiché comme du texte', async ({page}) => {
  const piege = '<img src=x onerror="window.pirate=1">';
  const [k] = enfants([piege, 'Enfant B']);
  k.s.t = piege;
  k.s.cust.csport.t = piege;
  k.ha.list[1].t = k.rw.req[0].t = k.ba.req[0].t = piege;
  await serveurParent(page, {copies: [ligne(k)]});
  const erreurs = await ouvrir(page);
  await connecter(page);
  await expect(cartes(page)).toContainText('<img');
  await ouvrirEnfant(page);
  await expect(page.locator('#sf-h')).toContainText('<img');
  await expect(fiche(page).locator('.sfa')).toContainText('<img');
  for (const rub of ['recompenses', 'habitudes', 'jour']) {
    await ouvrirRubrique(page, rub);
    await expect(page.locator('#sf-body')).toContainText('<img');
    await expect(page.locator('#sf-body img[src="x"]')).toHaveCount(0);
    await page.click('#sf-ret');
  }
  await expect(page.locator('#sf-body img[src="x"]')).toHaveCount(0);
  expect(await page.evaluate(() => window.pirate)).toBeUndefined();
  expect(erreurs).toEqual([]);
});

test('la tablette d’un enfant n’entre jamais dans l’écran du parent', async ({page}) => {
  await serveurParent(page, {copies: copies()});
  await page.addInitScript(() =>
    localStorage.setItem('mesVacances.parent', 'https://blsocgfhkxlgkjtrpirz.supabase.co'),
  );
  await ouvrir(page, famille([enfant('k1', 'Enfant A')]));
  await expect(page.locator('#v-aujourdhui')).toBeVisible();
  await expect(page.locator('#v-suivi')).toBeHidden();
  await expect(page.locator('[data-act="fa-ouvrir"]')).toHaveCount(0);
});

test.describe('application publiée', () => {
  test.use({serviceWorkers: 'block'});

  // Sert l'application locale sous l'adresse publiée, et note tout ce qui part vers Supabase (sans le laisser partir).
  async function publiee(page) {
    const versSupabase = [];
    await page.route('https://*.supabase.co/**', route => {
      versSupabase.push(route.request().url());
      return route.abort();
    });
    await page.route('https://zahrati.app/**', async route => {
      await route.fulfill(await fichierPublie('dist-test', route.request().url()));
    });
    return versSupabase;
  }

  test('« Moi, le parent » s’affiche au premier lancement, et rien ne part vers Supabase', async ({page}) => {
    const versSupabase = await publiee(page);
    await page.goto('https://zahrati.app/index.html');
    await expect(page.locator('#accueil')).toBeVisible();
    await expect(page.locator('[data-act="fa-ouvrir"]')).toBeVisible();
    await page.waitForTimeout(5000);
    expect(versSupabase).toEqual([]);
  });

  test('une tablette non reliée n’envoie rien, même après des changements', async ({page}) => {
    const versSupabase = await publiee(page);
    await page.goto('https://zahrati.app/index.html');
    await creerProfil(page);
    await espaceParent(page);
    await expect(page.locator('#c-suivi')).toBeVisible();
    await expect(page.locator('[data-act="rl-go"]')).toBeVisible();
    await rubrique(page, 'recompenses');
    await page.click('[data-act="bonus"][data-v="1"]');
    await page.waitForTimeout(6000); // un envoi partirait 4 secondes après l'enregistrement
    expect(versSupabase).toEqual([]);
    expect(await page.evaluate(() => localStorage.getItem('mesVacances.liaison'))).toBeNull();
  });

  test('une tablette non reliée avec un enfant ne demande que les décors, sans rien dire de lui', async ({
    page,
  }) => {
    const versSupabase = await publiee(page);
    const demandes = [];
    page.on('request', r => {
      if (r.url().includes('supabase')) demandes.push([r.method(), r.postData(), r.headers().authorization]);
    });
    await page.goto('https://zahrati.app/index.html');
    await creerProfil(page);
    await page.reload();
    await expect(page.locator('#v-aujourdhui')).toBeVisible();
    await page.waitForTimeout(5000);
    expect(versSupabase).toEqual(['https://bvosethvvzxayzbylsbp.supabase.co/rest/v1/rpc/decors_publies']);
    expect(demandes).toEqual([['POST', '{"p_connu":""}', undefined]]);
  });

  test('une session de parent oubliée ne vise que la production, jamais le test', async ({page}) => {
    const versSupabase = await publiee(page);
    await page.addInitScript(() => {
      const url = 'https://bvosethvvzxayzbylsbp.supabase.co';
      localStorage.setItem('mesVacances.parent', url);
      localStorage.setItem('mesVacances.supabase', JSON.stringify({url, acces: 'a', suite: 's', fin: 2e12}));
    });
    await page.goto('https://zahrati.app/index.html');
    await page.waitForTimeout(3000);
    expect(versSupabase.length).toBeGreaterThan(0);
    for (const adresse of versSupabase) expect(adresse).toContain('bvosethvvzxayzbylsbp.supabase.co');
  });
});

/* ——— Répondre aux habitudes ——— */

const habitude = page => fiche(page).locator('.sfa li[data-type="habitude"]');
const deuxHabitudes = noms => {
  const [a, b] = enfants(noms);
  a.ba.req.push({
    ...a.ba.req[1],
    id: 'habit3',
    jr: '2026-12-23',
    h: 'ha3',
    t: 'Boire de l’eau',
    a: 'شرب الماء',
  });
  return [ligne(a), ligne(b)];
};

test('valider une habitude : la réponse attend la tablette, puis on peut l’annuler', async ({page}) => {
  const etat = {copies: copies()};
  const recues = await serveurParent(page, etat);
  const erreurs = await ouvrir(page);
  await connecterEtOuvrir(page);
  await expect(fiche(page).locator('.sfa .sft b')).toHaveText('4');
  await habitude(page).getByRole('button', {name: 'Valider : Faire mon lit'}).click();
  await expect(habitude(page)).toContainText('Validée, en attente de la tablette');
  await expect(fiche(page).locator('.sfa .sft b')).toHaveText('3');
  expect(etat.demandes).toMatchObject([
    {
      famille_id: 'f1',
      enfant_gid: 'GIDTEST000k1',
      type: 'habitude',
      decision: 'accepter',
      cible_id: 'habit1',
    },
  ]);
  // toujours là après un rechargement
  await page.reload();
  await expect(habitude(page)).toContainText('en attente de la tablette');
  await habitude(page).getByRole('button', {name: 'Annuler'}).click();
  await expect(habitude(page).getByRole('button', {name: /Refuser/})).toBeVisible();
  expect(etat.demandes[0].statut).toBe('annulee');
  await habitude(page)
    .getByRole('button', {name: /Refuser/})
    .click();
  await expect(habitude(page)).toContainText('Refusée, en attente de la tablette');
  expect(ecrits(recues)).toEqual(['demandes', 'demandes', 'demandes']);
  expect(await deborde(page)).toBeLessThanOrEqual(0);
  expect(erreurs).toEqual([]);
});

const demandeDe = (page, type) => fiche(page).locator(`.sfa li[data-type="${type}"]`);

test('valider une bonne action en choisissant les pièces, ou la refuser', async ({page}) => {
  const etat = {copies: copies()};
  await serveurParent(page, etat);
  const erreurs = await ouvrir(page);
  await connecterEtOuvrir(page);
  const ligneAction = demandeDe(page, 'action');
  await ligneAction.getByRole('button', {name: 'Valider : Aider à table'}).click();
  await expect(page.locator('#shc')).toContainText('Combien de pièces d’or');
  await expect(page.locator('#shc [aria-pressed="true"]')).toHaveText('3');
  expect(etat.demandes).toEqual([]);
  await page.locator('#shc').getByRole('button', {name: '5', exact: true}).click();
  await expect(page.locator('#sheet')).toBeHidden();
  await expect(ligneAction).toContainText('Validée, en attente de la tablette');
  await expect(ligneAction).toContainText('+5 pièces d’or');
  expect(etat.demandes).toMatchObject([
    {type: 'action', decision: 'accepter', cible_id: 'action1', pieces: 5},
  ]);
  await ligneAction.getByRole('button', {name: 'Annuler'}).click();
  await ligneAction.getByRole('button', {name: /Refuser/}).click();
  await expect(ligneAction).toContainText('Refusée, en attente de la tablette');
  await expect(ligneAction).toContainText('+3 pièces d’or');
  expect(erreurs).toEqual([]);
});

test('accorder ou refuser une conversion', async ({page}) => {
  const etat = {copies: copies()};
  await serveurParent(page, etat);
  await ouvrir(page);
  await connecterEtOuvrir(page);
  const conversion = demandeDe(page, 'conversion');
  await conversion.getByRole('button', {name: 'Accorder : 8 pièces d’or'}).click();
  await expect(conversion).toContainText('Accordée, en attente de la tablette');
  expect(etat.demandes).toMatchObject([{type: 'conversion', decision: 'accepter', cible_id: 'conv1'}]);
  expect(etat.demandes[0]).not.toHaveProperty('pieces');
  await conversion.getByRole('button', {name: 'Annuler'}).click();
  await conversion.getByRole('button', {name: /Refuser/}).click();
  await expect(conversion).toContainText('Refusée, en attente de la tablette');
});

test('accorder une conversion sans assez de pièces : rien ne part', async ({page}) => {
  const [a, b] = enfants();
  a.ba.got = [];
  const etat = {copies: [ligne(a), ligne(b)]};
  await serveurParent(page, etat);
  await ouvrir(page);
  await connecterEtOuvrir(page);
  await demandeDe(page, 'conversion')
    .getByRole('button', {name: /Accorder/})
    .click();
  await expect(page.locator('#toast')).toHaveText('Pas assez de pièces d’or.');
  expect(etat.demandes || []).toEqual([]);
});

test('accorder ou refuser une récompense', async ({page}) => {
  const etat = {copies: copies()};
  await serveurParent(page, etat);
  const erreurs = await ouvrir(page);
  await connecterEtOuvrir(page);
  const recompense = demandeDe(page, 'recompense');
  await expect(fiche(page).locator('.sfa')).not.toContainText('sur la tablette');
  await recompense.getByRole('button', {name: 'Accorder : Choisir le film'}).click();
  // une confirmation d'abord : rien n'est parti
  const fenetre = page.locator('#shc');
  await expect(fenetre).toContainText(/Accorder «\sChoisir le film\s»\s\?.*a déjà réservé 6 étoiles/s);
  await fenetre.getByRole('button', {name: 'Annuler'}).click();
  expect(etat.demandes || []).toEqual([]);
  await recompense.getByRole('button', {name: 'Accorder : Choisir le film'}).click();
  await fenetre.getByRole('button', {name: 'Accorder'}).click();
  await expect(page.locator('#sheet')).toBeHidden();
  await expect(recompense).toContainText('Accordée, en attente de la tablette');
  expect(etat.demandes).toMatchObject([{type: 'recompense', decision: 'accepter', cible_id: 'recomp1'}]);
  expect(etat.demandes[0]).not.toHaveProperty('pieces');
  await recompense.getByRole('button', {name: 'Annuler'}).click();
  await recompense.getByRole('button', {name: /Refuser/}).click();
  await expect(recompense).toContainText('Refusée, en attente de la tablette');
  expect(await deborde(page)).toBeLessThanOrEqual(0);
  expect(erreurs).toEqual([]);
});

test('une récompense en arabe', async ({page}) => {
  await serveurParent(page, {copies: copies(['سلمى', 'يونس'])});
  await ouvrir(page);
  await page.locator('label:has([name="ob-lang"][value="ar"])').click();
  await connecterEtOuvrir(page);
  const recompense = demandeDe(page, 'recompense');
  await recompense.getByRole('button', {name: 'قبول: اختيار الفيلم'}).click();
  await expect(page.locator('#sht')).toHaveText('قبول «اختيار الفيلم»؟');
  await expect(page.locator('#shc')).toContainText('النجوم المحجوزة لهذا الطلب: 6 نجوم.');
  await expect(page.locator('#shc')).not.toContainText(/[a-zà-ÿ]{3,}/i);
  await page.locator('#shc').getByRole('button', {name: 'قبول'}).click();
  await expect(recompense).toContainText('مقبولة، بانتظار اللوحة');
  await recompense.getByRole('button', {name: 'إلغاء'}).click();
  await recompense.getByRole('button', {name: /رفض/}).click();
  await expect(recompense).toContainText('مرفوضة، بانتظار اللوحة');
  await expect(fiche(page).locator('.sfa')).not.toContainText(/[a-zà-ÿ]{3,}/i);
  expect(await deborde(page)).toBeLessThanOrEqual(0);
});

for (const [lang, note, accorder] of [
  ['fr', 'rechargez-la pour répondre d’ici', 'Accorder : 8 pièces d’or'],
  ['ar', 'أعيدوا تحميلها للردّ من هنا', 'قبول: 8 عملات ذهبية'],
])
  test(`tablette pas encore rechargée : aucun bouton pour la récompense (${lang})`, async ({page}) => {
    const anciennes = copies(['سلمى', 'يونس']);
    for (const c of anciennes) delete c.contenu.reponses;
    const etat = {copies: anciennes};
    await serveurParent(page, etat);
    await ouvrir(page);
    if (lang === 'ar') await page.locator('label:has([name="ob-lang"][value="ar"])').click();
    await connecterEtOuvrir(page);
    await expect(demandeDe(page, 'recompense').getByRole('button')).toHaveCount(0);
    await expect(fiche(page).locator('.sfa')).toContainText(note);
    // les autres demandes gardent leurs boutons
    await expect(demandeDe(page, 'conversion').getByRole('button', {name: accorder})).toBeVisible();
    expect(await deborde(page)).toBeLessThanOrEqual(0);
    // une fois rechargée, la tablette l'annonce dans sa copie suivante
    etat.copies = copies(['سلمى', 'يونس']).map(c => ({...c, maj_le: '2026-12-24T10:31:00+00:00'}));
    await page.click('#sf-lire');
    await expect(demandeDe(page, 'recompense').getByRole('button')).toHaveCount(2);
    await expect(fiche(page).locator('.sfa')).not.toContainText(note);
  });

test('une conversion en arabe', async ({page}) => {
  await serveurParent(page, {copies: copies(['سلمى', 'يونس'])});
  await ouvrir(page);
  await page.locator('label:has([name="ob-lang"][value="ar"])').click();
  await connecterEtOuvrir(page);
  await demandeDe(page, 'conversion').getByRole('button', {name: /قبول/}).click();
  await expect(demandeDe(page, 'conversion')).toContainText('مقبول، بانتظار اللوحة');
  await expect(fiche(page).locator('.sfa')).not.toContainText(/[a-zà-ÿ]{3,}/i);
  expect(await deborde(page)).toBeLessThanOrEqual(0);
});

test('valider une bonne action en arabe', async ({page}) => {
  await serveurParent(page, {copies: copies(['سلمى', 'يونس'])});
  await ouvrir(page);
  await page.locator('label:has([name="ob-lang"][value="ar"])').click();
  await connecterEtOuvrir(page);
  await demandeDe(page, 'action').getByRole('button', {name: /تأكيد/}).click();
  await expect(page.locator('#sht')).toHaveText('المساعدة في المائدة');
  await expect(page.locator('#shc')).not.toContainText(/[a-zà-ÿ]{3,}/i);
  await page.locator('#shc').getByRole('button', {name: '5', exact: true}).click();
  await expect(demandeDe(page, 'action')).toContainText('مؤكَّد، بانتظار اللوحة');
  expect(await deborde(page)).toBeLessThanOrEqual(0);
});

test('valider toutes les habitudes d’un coup, celle d’hier comprise', async ({page}) => {
  const etat = {copies: deuxHabitudes()};
  await serveurParent(page, etat);
  await ouvrir(page);
  await connecterEtOuvrir(page);
  await expect(habitude(page).nth(1)).toContainText('Habitude du mer. 23 déc.');
  await page.getByRole('button', {name: 'Valider les 2 habitudes'}).click();
  await expect(habitude(page)).toContainText([/Validée/, /Validée/]);
  await expect(page.getByRole('button', {name: /Valider les/})).toHaveCount(0);
  expect(etat.demandes.map(d => d.cible_id)).toEqual(['habit1', 'habit3']);
});

test('l’autre parent a déjà répondu, ou la tablette a déjà traité la réponse', async ({page}) => {
  const etat = {copies: copies()};
  await serveurParent(page, etat);
  await ouvrir(page);
  await connecterEtOuvrir(page);
  await expect(habitude(page)).toBeVisible();
  etat.demandes = [
    {id: 'd1', enfant_gid: 'GIDTEST000k1', type: 'habitude', decision: 'refuser', cible_id: 'habit1'},
  ];
  etat.demandes[0].statut = 'en_attente';
  await habitude(page)
    .getByRole('button', {name: /Valider/})
    .click();
  await expect(page.locator('#toast')).toContainText('déjà été envoyée');
  await expect(habitude(page)).toContainText('Refusée');
  etat.demandes[0].statut = 'appliquee';
  await habitude(page).getByRole('button', {name: 'Annuler'}).click();
  await expect(page.locator('#toast')).toContainText('Trop tard');
});

test('sans réseau, ou tablette retirée : aucune réponse n’est annoncée comme envoyée', async ({page}) => {
  const etat = {copies: copies()};
  await serveurParent(page, etat);
  await ouvrir(page);
  await connecterEtOuvrir(page);
  await expect(habitude(page)).toBeVisible();
  etat.panne = 'reseau';
  await habitude(page)
    .getByRole('button', {name: /Valider/})
    .click();
  await expect(page.locator('#toast')).toContainText('Pas de connexion');
  await expect(habitude(page).getByRole('button', {name: /Valider/})).toBeEnabled();
  Object.assign(etat, {panne: null, tablettes: []});
  await page.click('#sf-lire');
  await expect(fiche(page)).toContainText('Tablette retirée');
  await expect(habitude(page).getByRole('button')).toHaveCount(0);
});

test('répondre aux habitudes en arabe', async ({page}) => {
  await serveurParent(page, {copies: deuxHabitudes(['سلمى', 'يونس'])});
  await ouvrir(page);
  await page.locator('label:has([name="ob-lang"][value="ar"])').click();
  await connecterEtOuvrir(page);
  await expect(page.getByRole('button', {name: 'تأكيد العادات (2)'})).toBeVisible();
  await habitude(page).first().getByRole('button', {name: 'تأكيد: ترتيب سريري'}).click();
  await expect(habitude(page).first()).toContainText('مؤكَّدة، بانتظار اللوحة');
  await habitude(page).nth(1).getByRole('button', {name: /رفض/}).click();
  await expect(habitude(page).nth(1)).toContainText('مرفوضة، بانتظار اللوحة');
  await expect(fiche(page).locator('.sfa')).not.toContainText(/[a-zà-ÿ]{3,}/i);
  expect(await deborde(page)).toBeLessThanOrEqual(0);
});

/* ——— Aller d'un écran à l'autre ——— */

const listes = noms => {
  const [a, b] = enfants(noms);
  a.rw.list = [
    {id: 'r1', k: 'dessert', t: 'Choisir le dessert du soir', c: 6},
    {id: 'rnouvelle1', k: '', t: 'Aller à la piscine', a: 'الذهاب إلى المسبح', c: 25, ic: 'rocket'},
  ];
  a.ba.list = [{id: 'b1', k: '', t: 'Mettre la table', a: 'تجهيز المائدة', c: 3}];
  return [ligne(a), ligne(b)];
};

test('le menu d’un enfant : ses rubriques, et le bouton retour du téléphone remonte d’un écran', async ({
  page,
}) => {
  await serveurParent(page, {copies: listes()});
  const erreurs = await ouvrir(page);
  await connecterEtOuvrir(page);
  const menu = page.locator('nav.sfnav');
  await expect(menu.getByRole('button')).toHaveText([
    /Aujourd’hui.*Missions, habitudes, plan en cours/s,
    /Plans et programme.*1 sur 12/s,
    /Récompenses.*1 en attente · 2 sur 30/s,
    /Habitudes.*1 en attente · 3 sur 8/s,
    /Bonnes actions.*2 en attente · 1 sur 12/s,
    /Malus et défis.*0 sur 12/s,
    /Bilan.*Ce qui a été fait, à copier/s,
  ]);
  // ce qui ne se fait pas encore d'ici est dit dans sa rubrique
  await ouvrirRubrique(page, 'defis');
  await expect(page.locator('.sfrub')).toContainText('Donner un malus : sur la tablette.');
  await page.click('#sf-ret');

  await ouvrirRubrique(page, 'recompenses');
  await expect(page.locator('#sf-h')).toBeFocused();
  await expect(page.locator('#sf-s')).toHaveText('Enfant A');
  await expect(page.locator('.sfc li')).toHaveText([
    /Choisir le dessert du soir.*6 étoiles/s,
    /Aller à la piscine.*25 étoiles/s,
  ]);
  await expect(page.locator('.sfa li')).toHaveCount(1);
  // à la réouverture, on revient à la liste des rubriques de l'enfant
  await page.reload();
  await expect(page.locator('#sf-h')).toHaveText('Enfant A');
  await page.goBack();
  await expect(page.locator('#sf-h')).toHaveText('Vos enfants');
  await expect(page.locator('#sf-ret')).toBeHidden();

  await ouvrirEnfant(page, 1);
  await ouvrirRubrique(page, 'habitudes');
  await expect(page.locator('#sf-body .vide')).toContainText('Aucune habitude pour l’instant');
  expect(erreurs).toEqual([]);
});

test('chaque zone à toucher fait au moins 48 px, à 390 px de large', async ({page}) => {
  await page.setViewportSize({width: 390, height: 844});
  await serveurParent(page, {copies: listes()});
  await ouvrir(page);
  await connecter(page);
  await expect(cartes(page)).toHaveCount(2);
  const petites = () =>
    page
      .locator('#v-suivi button:visible')
      .evaluateAll(l =>
        l
          .map(b => [b.textContent.trim(), b.getBoundingClientRect()])
          .filter(([, r]) => Math.min(r.width, r.height) < 48),
      );
  expect(await petites()).toEqual([]);
  await ouvrirEnfant(page);
  expect(await petites()).toEqual([]);
  await ouvrirRubrique(page, 'recompenses');
  expect(await petites()).toEqual([]);
  expect(await deborde(page)).toBeLessThanOrEqual(0);
});

for (const [lang, accordee, refusee, anonyme] of [
  [
    'fr',
    /Choisir le film · Accordée le jeu\. 24 déc\..*a appliqué votre réponse/s,
    /Choisir le film · Refusée le/,
    /Récompense · Refusée le/,
  ],
  [
    'ar',
    /اختيار الفيلم · مقبولة بتاريخ.*طبّقت اللوحة ردّكم/s,
    /اختيار الفيلم · مرفوضة بتاريخ/,
    /مكافأة · مرفوضة بتاريخ/,
  ],
])
  test(`la trace des réponses aux récompenses (${lang})`, async ({page}) => {
    const etat = {copies: copies(['سلمى', 'يونس'])};
    await serveurParent(page, etat);
    await ouvrir(page);
    if (lang === 'ar') await page.locator('label:has([name="ob-lang"][value="ar"])').click();
    await connecterEtOuvrir(page);
    await ouvrirRubrique(page, 'recompenses');
    const trace = page.locator('.sftr li');
    await expect(trace).toHaveCount(0);
    // le parent refuse, la tablette applique : la demande quitte la copie, ce téléphone en garde le nom
    await demandeDe(page, 'recompense').getByRole('button').nth(1).click();
    await expect(demandeDe(page, 'recompense').getByRole('button')).toHaveCount(1);
    const suite = enfants(['سلمى', 'يونس']);
    suite[0].rw.req = [];
    etat.copies = suite.map(k => ligne(k, {maj_le: '2026-12-24T10:32:00+00:00'}));
    Object.assign(etat.demandes[0], {statut: 'appliquee', traitee_le: '2026-12-24T10:32:00+00:00'});
    await page.click('#sf-lire');
    await expect(trace).toHaveText([refusee]);
    // acceptée : le nom vient des données de l'enfant ; refusée par l'autre parent : sans nom
    const film = {id: 'recomp1', k: '', t: 'Choisir le film', a: 'اختيار الفيلم', c: 6, at: 1};
    suite[0].rw.got = [film];
    etat.copies = suite.map(k => ligne(k, {maj_le: '2026-12-24T10:33:00+00:00'}));
    const autre = {...etat.demandes[0], id: 'autre'};
    etat.demandes = [{...autre, id: 'oui', decision: 'accepter'}, autre];
    await page.click('#sf-lire');
    await expect(trace).toHaveText([accordee, anonyme]);
    expect(await deborde(page)).toBeLessThanOrEqual(0);
    // la déconnexion efface les noms retenus
    expect(await page.evaluate(() => localStorage.getItem('mesVacances.refus'))).toContain('Choisir le film');
    await page.click('#sf-ret');
    await page.click('#sf-ret');
    await ouvrirMonCompte(page);
    await page.click('[data-act="fa-quit"]');
    await page.click('[data-act="fa-quit-ok"]');
    expect(await page.evaluate(() => localStorage.getItem('mesVacances.refus'))).toBeNull();
  });

for (const [largeur, colonnes] of [
  [768, false],
  [1024, true],
])
  test(`à ${largeur} px : ${colonnes ? 'la liste à côté du contenu' : 'les écrans du téléphone'}`, async ({
    page,
  }) => {
    await serveurParent(page, {copies: listes(['سلمى', 'يونس'])});
    await ouvrir(page);
    await page.setViewportSize({width: largeur, height: 800});
    await page.locator('label:has([name="ob-lang"][value="ar"])').click();
    await connecter(page);
    await expect(cartes(page)).toHaveCount(2);
    if (!colonnes) {
      await expect(page.locator('nav.sfnav')).toHaveCount(0);
      expect(await deborde(page)).toBeLessThanOrEqual(0);
      return;
    }
    // le premier enfant est déjà ouvert sur « Aujourd'hui »
    await expect(page.locator('#sf-h')).toHaveText('اليوم · سلمى');
    await expect(page.locator('#sf-ret')).toBeHidden();
    await ouvrirRubrique(page, 'recompenses');
    await expect(page.locator('#sf-h')).toHaveText('المكافآت · سلمى');
    await expect(page.locator('.sfc li')).toHaveCount(2);
    const liste = await cartes(page).first().boundingBox();
    const contenu = await page.locator('.sfc').boundingBox();
    expect(liste.x).toBeGreaterThan(contenu.x + contenu.width); // de droite à gauche
    await ouvrirEnfant(page, 1);
    await expect(page.locator('#sf-h')).toHaveText('اليوم · يونس');
    await ouvrirCompte(page);
    await expect(page.locator('#c-tab')).toBeVisible();
    expect(await deborde(page)).toBeLessThanOrEqual(0);
    // plus étroit : l'écran du téléphone, sans rien perdre
    await page.setViewportSize({width: 600, height: 800});
    await expect(page.locator('#sf-h')).toHaveText('اللوحات والحساب');
    await expect(page.locator('#sf-ret')).toBeVisible();
  });

/* ——— La page « Tablettes et compte » à 360 px ——— */

const COMPTE = {
  fr: {
    envoi: 'Dernier envoi : mer. 23 déc., 16:09',
    boutons: ['Changer mon mot de passe', 'Se déconnecter'],
  },
  ar: {
    envoi: 'آخر إرسال: الأربعاء، 23 ديسمبر، 16:09',
    boutons: ['تغيير كلمة المرور', 'تسجيل الخروج'],
  },
};
/* Vrai si les deux bouts du texte sont écrits sur la même ligne. */
const memeLigne = (element, debut, fin) =>
  element.evaluate(
    (n, [a, b]) => {
      const texte = n.firstChild;
      const haut = i => {
        const r = document.createRange();
        r.setStart(texte, i);
        r.setEnd(texte, i + 1);
        return r.getBoundingClientRect().top;
      };
      return Math.abs(haut(texte.textContent.indexOf(a)) - haut(texte.textContent.lastIndexOf(b))) < 4;
    },
    [debut, fin],
  );

async function ouvrirLeCompte(page, lang) {
  await page.setViewportSize({width: 360, height: 780});
  const [a] = copies();
  const vu = '2026-12-23T15:09:00.000Z';
  const tablettes360 = [{id: 'ap7', relie_le: ENVOI, vu_le: vu, enfants: [a.enfant_gid]}];
  await serveurParent(page, {copies: [a], tablettes: tablettes360});
  const erreurs = await ouvrir(page);
  if (lang === 'ar') await page.locator('label:has([name="ob-lang"][value="ar"])').click();
  await connecter(page);
  await ouvrirCompte(page);
  return erreurs;
}
const photo = (page, nom) =>
  process.env.VUE &&
  page.screenshot({path: `${process.env.VUE}/${nom}.png`, fullPage: true, animations: 'disabled'});

for (const [lang, T] of Object.entries(COMPTE)) {
  test(`heure sur 24 h, jamais coupée de la date (${lang})`, async ({page}) => {
    const erreurs = await ouvrirLeCompte(page, lang);
    const date = tablettes(page).locator('small');
    await expect(date).toHaveText(T.envoi);
    expect(await memeLigne(date, '23', '16:09')).toBe(true);
    const accordLe = page.locator('#c-votre-accord p');
    await expect(accordLe).toHaveText(/[,،]\s\d\d:\d\d$/);
    expect(await memeLigne(accordLe, '24', ':')).toBe(true);
    expect(await deborde(page)).toBeLessThanOrEqual(0);
    expect(erreurs).toEqual([]);
  });

  test(`le compte : relier à côté de la phrase, ses gestes dans « Mon compte » (${lang})`, async ({page}) => {
    const erreurs = await ouvrirLeCompte(page, lang);
    const boite = async selecteur => page.locator(selecteur).boundingBox();
    const phrase = await boite('#c-tab .sfrel p');
    const relier = await boite('#c-tab [data-act="fa-code"]');
    // à côté, pas dessous : à gauche en arabe, à droite en français
    expect(relier.y).toBeLessThan(phrase.y + phrase.height);
    expect(relier.y + relier.height).toBeGreaterThan(phrase.y);
    expect(lang === 'ar' ? relier.x + relier.width <= phrase.x : relier.x >= phrase.x + phrase.width).toBe(
      true,
    );
    expect(relier.height).toBeGreaterThanOrEqual(44);
    await expect(page.locator('#sf-body').locator('[data-act="fa-mdp"], [data-act="fa-quit"]')).toHaveCount(
      0,
    );
    expect(await deborde(page)).toBeLessThanOrEqual(0);
    await photo(page, `compte-${lang}`);
    await ouvrirMonCompte(page);
    await expect(page.locator('#mc-adr')).toHaveText(PARENT.email);
    await expect(page.locator('#shc .btn2')).toHaveText(T.boutons);
    for (const b of await page.locator('#shc .btn2').all())
      expect((await b.boundingBox()).height).toBeGreaterThanOrEqual(44);
    await photo(page, `mon-compte-${lang}`);
    expect(erreurs).toEqual([]);
  });
}
