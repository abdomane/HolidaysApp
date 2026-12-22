// Le téléphone du parent : « Je suis parent » au premier lancement, connexion, puis suivi en lecture seule.
import {expect, test} from '@playwright/test';
import {enfant, famille} from '../fixtures/jeux.js';
import {ouvrir} from '../support/app.js';
import {PARENT, connecter, enfants, ligne, serveurParent} from '../support/serveur-parent.js';

const copies = noms => enfants(noms).map(k => ligne(k));
const cartes = page => page.locator('#sf-body .sf');
const deborde = page => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);

test('le parent se connecte et voit ses enfants, sans rien écrire', async ({page}) => {
  const recues = await serveurParent(page, {copies: copies()});
  const erreurs = await ouvrir(page);
  await connecter(page);
  await expect(cartes(page)).toHaveCount(2);
  const a = cartes(page).first();
  await expect(a.locator('h2')).toHaveText('Enfant A');
  await expect(a.locator('.sfe')).toHaveText(/Tablette reliée.*jeu\. 24 déc\., 11:30/);
  await expect(a.locator('.sfa li')).toHaveText([
    /Habitude.*Faire mon lit.*\+1 pièce d’or/,
    /Bonne action.*Aider à table.*\+3 pièces d’or/,
    /Conversion.*8 pièces d’or.*\+2 étoiles/,
    /Récompense.*Choisir le film.*6 étoiles/,
  ]);
  await expect(a.locator('.sfl').first().locator('li.fait')).toHaveCount(3);
  await expect(a.locator('.sfp')).toContainText('Vacances de Noël');
  await expect(a.locator('.sfp')).toContainText('jour 6 sur 16');
  await expect(cartes(page).nth(1).locator('.sfa')).toHaveCount(0);
  await expect(page.locator('.tabs')).toBeHidden();
  expect(await deborde(page)).toBeLessThanOrEqual(0);

  // rien d'autre que la connexion n'est envoyé, et les données des enfants ne restent pas sur le téléphone
  expect(recues.filter(r => r.methode !== 'GET').map(r => r.table)).toEqual(['token']);
  const garde = await page.evaluate(() => JSON.stringify(localStorage));
  expect(garde).not.toContain('Enfant A');
  expect(garde).not.toContain(PARENT.motDePasse);
  expect(erreurs).toEqual([]);
});

test('en arabe : textes, noms et sens de lecture', async ({page}) => {
  await serveurParent(page, {copies: copies(['سلمى', 'يونس'])});
  await ouvrir(page);
  await page.locator('label:has([name="ob-lang"][value="ar"])').click();
  await expect(page.locator('[data-act="fa-ouvrir"]')).toHaveText('أنا من الوالدين: متابعة أطفالي عن بُعد');
  await connecter(page);
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.locator('#v-suivi h1')).toHaveText('متابعة الأطفال');
  const a = cartes(page).first();
  await expect(a.locator('h2')).toHaveText('سلمى');
  await expect(a.locator('.sfa li').first()).toHaveText(/عادة.*ترتيب سريري/);
  await expect(a.locator('.sfa li').nth(1)).toContainText('المساعدة في المائدة');
  await expect(a.locator('.sfp')).toContainText('عطلة الشتاء');
  await expect(a).not.toContainText(/Tablette|Missions|Habitude|Plan/);
  expect(await deborde(page)).toBeLessThanOrEqual(0);

  await page.click('#sf-lang');
  await expect(page.locator('#v-suivi h1')).toHaveText('Suivi des enfants');
  await expect(a.locator('.sfe')).toContainText('Tablette reliée');
});

test('le téléphone reste connecté au rechargement, puis se déconnecte', async ({page}) => {
  await serveurParent(page, {copies: copies()});
  await ouvrir(page);
  await connecter(page);
  await expect(cartes(page)).toHaveCount(2);
  await page.reload();
  await expect(cartes(page)).toHaveCount(2);
  await page.click('[data-act="fa-quit"]');
  await page.click('[data-act="fa-quit-ok"]');
  await expect(page.locator('#ob')).toBeVisible();
  await expect(page.locator('#v-suivi')).toBeHidden();
  await page.reload();
  await expect(page.locator('#ob')).toBeVisible();
});

test('mauvais mot de passe : un message, l’adresse est gardée, et on peut revenir', async ({page}) => {
  await serveurParent(page, {copies: [], jetons: 400});
  await ouvrir(page);
  await connecter(page);
  await expect(page.locator('#fa-form [role=alert]')).toHaveText('Adresse ou mot de passe incorrect.');
  await expect(page.locator('#fa-mail')).toHaveValue(PARENT.email);
  await expect(page.locator('#fa-mdp')).toHaveValue('');
  await page.click('[data-act="fa-retour"]');
  await expect(page.locator('#ob')).toBeVisible();
  await expect(page.locator('#v-suivi')).toBeHidden();
});

test('coupure de réseau : les dernières données restent affichées', async ({page}) => {
  const etat = {copies: copies()};
  await serveurParent(page, etat);
  await ouvrir(page);
  await connecter(page);
  await expect(cartes(page)).toHaveCount(2);
  etat.panne = 'reseau';
  await page.click('[data-act="fa-lire"]');
  await expect(page.locator('#sf-body [role=alert]')).toContainText('Pas de connexion');
  await expect(cartes(page)).toHaveCount(2);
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
  await expect(cartes(page).first().locator('.sfe.vieux')).toContainText('Tablette retirée');
  await expect(cartes(page).nth(1).locator('.warn')).toContainText('version plus récente');
  Object.assign(etat, {copies: [], relies: []});
  await page.click('[data-act="fa-lire"]');
  await expect(page.locator('#sf-body .vide')).toContainText('Aucune tablette');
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
  await expect(cartes(page).locator('h2')).toContainText('<img');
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

  test('« Je suis parent » n’existe pas, et rien ne part vers Supabase', async ({page, baseURL}) => {
    const versSupabase = [];
    page.on('request', q => q.url().includes('supabase.co') && versSupabase.push(q.url()));
    await page.route('https://abdomane.github.io/**', async route => {
      const {pathname} = new URL(route.request().url());
      await route.fulfill({response: await route.fetch({url: baseURL + pathname})});
    });
    // même si une session de parent traînait
    await page.addInitScript(() => {
      const url = 'https://bvosethvvzxayzbylsbp.supabase.co';
      localStorage.setItem('mesVacances.parent', url);
      localStorage.setItem('mesVacances.supabase', JSON.stringify({url, acces: 'a', suite: 's', fin: 2e12}));
    });
    await page.goto('https://abdomane.github.io/index.html');
    await expect(page.locator('#ob')).toBeVisible();
    await expect(page.locator('[data-act="fa-ouvrir"]')).toHaveCount(0);
    await expect(page.locator('#v-suivi')).toBeHidden();
    expect(versSupabase).toEqual([]);
  });
});
