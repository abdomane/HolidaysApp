// Audit du 2026-12-25, constat 1 : une mission faite se réduit à une ligne « Fait · Modifier », sans changer l'ordre.
import {AUJOURDHUI, enfant, famille, jour, journee} from '../fixtures/jeux.js';
import {fermer, fermerFelicitations, lire, onglet, ouvrir} from '../support/app.js';
import {expect, test} from '../support/test.js';

const CUST = {
  csport: {t: 'Sport', ic: 'ball', col: 'rose', note: false, k: ''},
  cdessin: {t: 'Dessin', ic: 'star', col: 'rose', note: true, k: ''},
};
const TACHES = ['h', 'j', 'l', 'e', 'a', 'csport', 'cdessin'];
const jeu = (lang = 'fr', jours = {}) =>
  famille([enfant('k1', 'Enfant A', {reglages: {tasks: TACHES, cust: CUST}, jours})], {lang});
const faite = () => ({[AUJOURDHUI]: journee()});
const pan = (page, id) => page.locator(`#pan-${id}`);
const modifier = (page, id) => pan(page, id).locator('.pmod');
const plie = /\bplie\b/;

for (const lang of ['fr', 'ar'])
  test(`les missions faites tiennent sur une ligne, dans le même ordre (${lang})`, async ({page}) => {
    const erreurs = await ouvrir(page, jeu(lang, faite()));
    const ordre = await page.locator('#panels .pan').evaluateAll(l => l.map(e => e.id.slice(4)));
    expect(ordre).toEqual(TACHES);
    for (const id of ['h', 'j', 'l', 'e', 'a']) {
      await expect(pan(page, id)).toHaveClass(plie);
      await expect(pan(page, id).locator('.st')).toHaveText(lang === 'fr' ? 'Fait' : 'تمّ');
      await expect(modifier(page, id)).toHaveText(lang === 'fr' ? 'Modifier' : 'تعديل');
      const {height} = await pan(page, id).boundingBox();
      expect(height).toBeLessThan(80);
      expect((await modifier(page, id).boundingBox()).height).toBeGreaterThanOrEqual(44);
    }
    for (const id of ['csport', 'cdessin']) await expect(pan(page, id)).not.toHaveClass(plie);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(
      0,
    );
    if (process.env.VUE) {
      await page.screenshot({path: `${process.env.VUE}/a-${lang}.png`, fullPage: true});
      await modifier(page, 'e').click();
      await modifier(page, 'h').click();
      await page.screenshot({path: `${process.env.VUE}/a-${lang}-ouvert.png`, fullPage: true});
    }
    expect(erreurs).toEqual([]);
  });

test('« Je l’ai fait » replie, « Modifier » rouvre, et on peut annuler', async ({page}) => {
  await ouvrir(page, jeu());
  await page.click('#pan-csport [data-act="x-k"]');
  await expect(pan(page, 'csport')).toHaveClass(plie);
  await modifier(page, 'csport').click();
  await expect(pan(page, 'csport')).not.toHaveClass(plie);
  await pan(page, 'csport').getByRole('button', {name: 'Replier'}).click();
  await expect(pan(page, 'csport')).toHaveClass(plie);
  await modifier(page, 'csport').click();
  await pan(page, 'csport').getByText('Je ne l’ai pas encore fait').click();
  await expect(pan(page, 'csport')).not.toHaveClass(/done/);
  await expect.poll(async () => (await lire(page)).kids[0].d[AUJOURDHUI]?.x?.csport?.k).toBe(false);
  // refaite : elle se replie de nouveau
  await page.click('#pan-csport [data-act="x-k"]');
  await expect(pan(page, 'csport')).toHaveClass(plie);
});

test('la carte ne se referme pas pendant une saisie, mais au retour sur l’écran', async ({page}) => {
  await ouvrir(page, jeu());
  // l'écriture : la page rend la mission faite, le livre reste à noter
  await page.click('#pan-e [data-n="2"]');
  await fermer(page);
  await page.fill('#e-b', 'Cahier bleu');
  await page.click('#pan-e [data-n="1"]');
  await expect(page.locator('#e-b')).toHaveValue('Cahier bleu');
  // l'anglais : le premier mot écrit suffit, puis le temps passé se choisit
  await page.locator('#a-n').pressSequentially('the colours');
  await page.click('#pan-a [data-m="20"]');
  await expect(page.locator('#a-n')).toHaveValue('the colours');
  // une tâche libre avec une note
  await page.click('#pan-cdessin [data-act="x-k"]');
  await page.locator('#xn-cdessin').fill('Un chat');
  // la troisième histoire atteint l'objectif : on peut encore en ajouter
  for (const t of ['Une', 'Deux', 'Trois', 'Quatre']) {
    await page.fill('#l-in', t);
    await page.click('[data-act="l-add"]');
  }
  await expect(page.locator('#sub-l')).toHaveText('4 sur 3 histoires');
  for (const id of ['e', 'a', 'cdessin', 'l']) await expect(pan(page, id)).not.toHaveClass(plie);
  await onglet(page, 'habitudes');
  await onglet(page, 'aujourdhui');
  for (const id of ['e', 'a', 'cdessin', 'l']) await expect(pan(page, id)).toHaveClass(plie);
  await modifier(page, 'cdessin').click();
  await expect(page.locator('#xn-cdessin')).toHaveValue('Un chat');
});

test('les versets : « Modifier » ouvre la correction, puis la mission se replie', async ({page}) => {
  await ouvrir(page, jeu('fr', {[jour(23)]: journee()}));
  await page.click('[data-act="h-ok"]');
  await expect(pan(page, 'h')).toHaveClass(plie);
  await fermer(page);
  await modifier(page, 'h').click();
  await page.click('[data-act="h-minus"]');
  await page.click('[data-act="h-save"]');
  await expect(pan(page, 'h')).toHaveClass(plie);
  await expect.poll(async () => (await lire(page)).kids[0].d[AUJOURDHUI]?.h?.n).toBe(2);
  // les sourates d'hier, faites aussi, sont repliées ; un autre jour ne garde pas une carte ouverte ici
  await page.click('[data-act="prev"]');
  await expect(pan(page, 'j')).toHaveClass(plie);
  await modifier(page, 'j').click();
  await expect(pan(page, 'j')).not.toHaveClass(plie);
  await page.click('[data-act="next"]');
  await page.click('[data-act="prev"]');
  await expect(pan(page, 'j')).toHaveClass(plie);
});

test('au clavier, on reste dans la mission quand elle se replie ou s’ouvre', async ({page}) => {
  await ouvrir(page, jeu('fr', faite()));
  await page.locator('#pan-csport [data-act="x-k"]').focus();
  await page.keyboard.press('Enter');
  await expect(modifier(page, 'csport')).toBeFocused();
  await expect(modifier(page, 'csport')).toHaveAccessibleName(/Modifier\s: Sport/);
  await expect(modifier(page, 'csport')).toHaveAccessibleDescription('Fait');
  await expect(modifier(page, 'csport')).toHaveAttribute('aria-expanded', 'false');
  await page.keyboard.press('Enter');
  await expect(page.locator('#pan-csport h3')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(pan(page, 'csport').getByText('Je ne l’ai pas encore fait')).toBeFocused();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await expect(modifier(page, 'csport')).toBeFocused();
  await modifier(page, 'h').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#pan-h h3')).toBeFocused();
});

test('la journée complète et les étoiles ne changent pas', async ({page}) => {
  await ouvrir(page, jeu('fr', faite()));
  await expect(page.locator('#hstars')).toHaveText('5');
  await page.click('#pan-csport [data-act="x-k"]');
  await page.click('#pan-cdessin [data-act="x-k"]');
  await fermerFelicitations(page);
  await expect(page.locator('#hstars')).toHaveText('9');
  await expect(page.locator('#focus .focus.fete')).toBeVisible();
});
