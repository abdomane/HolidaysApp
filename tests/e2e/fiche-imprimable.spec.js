// La fiche à imprimer (ou à enregistrer en PDF) pour un enfant sans tablette.
import {expect, test} from '@playwright/test';
import {enfant, famille, jour} from '../fixtures/jeux.js';
import {espaceParent, lire, ouvrir} from '../support/app.js';

const HABITUDES = [
  {id: 'ha1', k: 'lit', t: 'Faire mon lit', c: 1, i: '🛏️'},
  {id: 'ha2', k: '', t: 'Ranger le cartable', a: 'ترتيب الحقيبة', c: 2, i: '🎒'},
];
const CUST = {
  csport: {t: 'Sport', ic: 'ball', col: 'rose', note: false, k: 'sport'},
};
const unEnfant = (nom = 'Enfant A', reglages = {}, reste = {}) =>
  enfant('k1', nom, {
    reglages: {types: {[jour(25)]: 'r'}, tasks: ['h', 'j', 'l', 'csport'], cust: CUST, ...reglages},
    ha: {list: HABITUDES},
    ...reste,
  });
const pages = page => page.locator('#fiche .fp:not(.fjeu, .fdiplome)');

async function ouvrirFiche(page, kid = unEnfant(), plus = {}) {
  await page.addInitScript(() => (window.print = () => (window.imprime = (window.imprime || 0) + 1)));
  const erreurs = await ouvrir(page, famille([kid], plus));
  await espaceParent(page, 'plans');
  await page.click('[data-act="fiche"]');
  await expect(page.locator('#fiche')).toBeVisible();
  return erreurs;
}
/* Une page par semaine, son coloriage, et le diplôme. */
const avecJeux = semaines => 2 * semaines + 1;
/* Le nombre de pages du vrai PDF que le navigateur produit. */
async function pagesDuPdf(page) {
  const pdf = await page.pdf({preferCSSPageSize: true});
  return (pdf.toString('latin1').match(/\/Type\s*\/Page\b(?!s)/g) || []).length;
}

test('le programme à venir, une page par semaine, prêt à imprimer', async ({page}) => {
  const erreurs = await ouvrirFiche(page);
  await expect(pages(page)).toHaveCount(2);
  const une = pages(page).first();
  await expect(une).toContainText('Mon programme – Enfant A');
  await expect(une).toContainText('Semaine 1 sur 2');
  await expect(une.locator('thead th[data-d]')).toHaveCount(7);
  const mem = une.locator('tr[data-id="h"] td');
  await expect(mem.first()).toHaveText('1 à 3');
  await expect(mem.nth(1)).toHaveText('–'); // repos
  await expect(mem.nth(2)).toHaveText('4 à 6');
  await expect(une.locator('tr[data-id="csport"] .fcase')).toHaveCount(6);
  await expect(une.locator('tr[data-id="ha1"] .fcase')).toHaveCount(7);
  await expect(une).toContainText('Faire mon lit');
  await expect(pages(page).nth(1).locator('tr[data-id="h"]')).toContainText('Récitation');
  await page.click('[data-act="fiche-imp"]');
  expect(await page.evaluate(() => window.imprime)).toBe(1);
  expect(erreurs).toEqual([]);
});

test('le PDF a une page par semaine, sans le reste de l’application', async ({page}) => {
  await ouvrirFiche(page);
  expect(await pagesDuPdf(page)).toBe(avecJeux(2));
  await page.emulateMedia({media: 'print'});
  await expect(page.locator('main')).toBeHidden();
  await expect(page.locator('[data-act="fiche-imp"]')).toBeHidden();
  await expect(pages(page).first()).toBeVisible();
});

test('le cas le plus chargé tient sur une page par semaine', async ({page}) => {
  const long = i => `Une tâche libre au nom assez long ${i}`;
  const cust = Object.fromEntries(
    [1, 2, 3, 4, 5].map(i => [`cust000${i}`, {t: long(i), ic: 'ball', col: 'rose', note: false, k: ''}]),
  );
  const list = Array.from({length: 8}, (_, i) => ({
    id: `habi${i}`,
    k: '',
    t: `Une habitude au nom assez long ${i}`,
    c: 1,
    i: '🎒',
  }));
  const reglages = {
    tasks: ['h', 'j', 'l', 'e', 'a', ...Object.keys(cust)],
    cust,
    start: jour(24),
    end: '2027-02-23',
    rev: {t: '', auto: false, l: Array.from({length: 20}, (_, i) => 90 + i)},
  };
  await ouvrirFiche(page, unEnfant('Enfant A', reglages, {ha: {list}}));
  await expect(pages(page)).toHaveCount(9);
  expect(await pagesDuPdf(page)).toBe(avecJeux(9));
});

test('dix lignes, des noms longs et la place pour noter tiennent sur une page', async ({page}) => {
  const list = Array.from({length: 5}, (_, i) => ({
    id: `habi${i}`,
    k: '',
    t: `Une habitude au nom long ${i}`,
    c: 1,
    i: '🎒',
  }));
  const reglages = {
    tasks: ['h', 'j', 'l', 'e', 'a'],
    rev: {t: '', auto: false, l: Array.from({length: 20}, (_, i) => 90 + i)},
  };
  await ouvrirFiche(page, unEnfant('Enfant A', reglages, {ha: {list}}));
  await expect(pages(page).first().locator('.fnotes div')).toHaveCount(7);
  expect(await pagesDuPdf(page)).toBe(avecJeux(2));
});

test('un coloriage différent chaque semaine et un diplôme, que le parent peut retirer', async ({page}) => {
  await ouvrirFiche(page, unEnfant('Enfant A', {g: 'm'}));
  const dessins = page.locator('#fiche .fjeu .colo');
  await expect(dessins).toHaveCount(2);
  expect(await dessins.nth(0).innerHTML()).not.toBe(await dessins.nth(1).innerHTML());
  await expect(page.locator('#fiche .fjeu').first().locator('li')).toHaveCount(7);
  await expect(page.locator('#fiche .fdiplome')).toContainText('Bravo Enfant A');
  await expect(page.locator('#fiche .fdiplome')).toContainText('fier de toi');
  // rien d'illisible à l'impression : les images sont toutes chargées
  await expect
    .poll(() => page.locator('#fiche img').evaluateAll(l => l.every(i => i.complete && i.naturalWidth > 0)))
    .toBe(true);
  await page.uncheck('#fi-jeux');
  await expect(page.locator('#fiche .fdiplome')).toBeHidden();
  expect(await pagesDuPdf(page)).toBe(2);
});

test('fermer rend l’espace parent, et une impression ordinaire n’est pas changée', async ({page}) => {
  await ouvrirFiche(page);
  await page.keyboard.press('Escape');
  await expect(page.locator('#fiche')).toBeHidden();
  await expect(page.locator('#v-parent')).toBeVisible();
  await expect(page.locator('[data-act="fiche"]')).toBeFocused();
  await page.emulateMedia({media: 'print'});
  await expect(page.locator('main')).toBeVisible();
});

test('plan terminé : rien à imprimer', async ({page}) => {
  await ouvrir(page, famille([unEnfant('Enfant A', {start: jour(1), end: jour(10)})]));
  await espaceParent(page, 'plans');
  await expect(page.locator('#c-plans')).toBeVisible();
  await expect(page.locator('[data-act="fiche"]')).toHaveCount(0);
});

test('un nom avec des balises reste du texte', async ({page}) => {
  const erreurs = await ouvrirFiche(page, unEnfant('<img src=x onerror=alert(1)>'));
  await expect(pages(page).first()).toContainText('<img src=x');
  await expect(page.locator('#fiche img[src="x"]')).toHaveCount(0);
  expect(erreurs).toEqual([]);
});

test('en arabe, de droite à gauche', async ({page}) => {
  await ouvrirFiche(page, unEnfant('سلمى'), {lang: 'ar'});
  const une = pages(page).first();
  await expect(une).toContainText('برنامج سلمى');
  await expect(une).toContainText('ترتيب الحقيبة');
  expect(await une.innerText()).not.toMatch(/[a-zàéèê]{3,}/i);
  const jeux = await page.locator('#fiche .fjeu, #fiche .fdiplome').allInnerTexts();
  expect(jeux.join(' ')).toContain('أحسنتِ يا سلمى');
  expect(jeux.join(' ')).not.toMatch(/[a-zàéèê]{3,}/i);
  const [premier, dernier] = await Promise.all(
    [0, 6].map(i => une.locator('thead th[data-d]').nth(i).boundingBox()),
  );
  expect(premier.x).toBeGreaterThan(dernier.x);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  expect(await pagesDuPdf(page)).toBe(avecJeux(2));
});

test('après trois jours sur papier, l’enfant note les jours passés sur la tablette', async ({page}) => {
  await ouvrir(page, famille([unEnfant('Enfant A', {start: jour(21), types: {}})]));
  // un badge gagné ouvre sa fenêtre un peu après : on la ferme dès qu'elle gêne
  await page.addLocatorHandler(page.getByRole('button', {name: 'Merci'}), b => b.click());
  for (let i = 0; i < 3; i++) await page.click('[data-act="prev"]');
  for (const j of [21, 22, 23]) {
    await page.click('#pan-csport [data-act="x-ok"], #pan-csport .btn');
    await expect(page.locator('#pan-csport')).toHaveClass(/done/);
    await page.click('#pan-h [data-act="h-other"]');
    await page.click('[data-act="h-save"]');
    const note = async () => {
      const x = (await lire(page)).kids[0].d[jour(j)] || {};
      return [!!x.x?.csport?.k, typeof x.h?.n];
    };
    await expect.poll(note).toEqual([true, 'number']);
    await page.click('[data-act="next"]');
  }
});
