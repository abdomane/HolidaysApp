// L'application ouverte deux fois sur la même tablette : une seule fenêtre écrit, rien de noté ne se perd.
import {enfant, famille} from '../fixtures/jeux.js';
import {espaceParent, lire, onglet, ouvrir, versOnglet} from '../support/app.js';
import {expect, test} from '../support/test.js';

const jeu = lang => ({...famille([enfant('k1', 'Enfant A')]), lang});
const cocher = (page, i) => page.locator('#ha-body .hr').nth(i).locator('.hk').click();
const cochees = async page => (await lire(page)).kids[0].ba.req.map(x => x.h).sort();
const message = page => page.locator('#ailleurs');

/* Le système masque ou réaffiche la fenêtre. */
const masquer = (page, cachee = true) =>
  page.evaluate(h => {
    Object.defineProperty(document, 'hidden', {value: h, configurable: true});
    Object.defineProperty(document, 'visibilityState', {value: h ? 'hidden' : 'visible', configurable: true});
    document.dispatchEvent(new Event('visibilitychange'));
  }, cachee);
const revenir = async page => {
  const recharge = page.waitForEvent('load');
  await masquer(page, false);
  await recharge;
};
async function deuxFenetres(page, context, lang = 'fr') {
  await ouvrir(page, jeu(lang), {hash: '#habitudes'});
  const autre = await context.newPage();
  await ouvrir(autre, undefined, {hash: '#habitudes'});
  await expect(autre.locator('#ha-body .hr')).toHaveCount(4);
  return autre;
}

test('masquer l’ancienne fenêtre n’efface pas ce qui est noté dans la nouvelle, et inversement', async ({
  page,
  context,
}) => {
  const autre = await deuxFenetres(page, context);
  await cocher(autre, 0);
  await expect.poll(() => cochees(autre)).toEqual(['ha1']);
  await masquer(page);
  expect(await cochees(autre)).toEqual(['ha1']);

  // l'enfant revient à la première fenêtre : elle relit ce qui a été noté, puis c'est elle qui écrit
  await masquer(autre);
  await revenir(page);
  await expect(message(page)).toBeHidden();
  await expect(page.locator('#ha-body .hpt b')).toHaveText('1/4');
  await cocher(page, 1);
  await expect.poll(() => cochees(page)).toEqual(['ha1', 'ha2']);
  await autre.evaluate(() => dispatchEvent(new Event('pagehide')));
  await masquer(autre);
  expect(await cochees(page)).toEqual(['ha1', 'ha2']);
});

for (const [lang, texte, bouton] of [
  ['fr', 'Zahrati est ouverte dans une autre fenêtre.', 'Continuer ici'],
  ['ar', 'زهرتي مفتوحة في نافذة أخرى.', 'المتابعة هنا'],
])
  test(`deux fenêtres visibles : l’ancienne propose de continuer ici (${lang})`, async ({page, context}) => {
    const autre = await deuxFenetres(page, context, lang);
    await expect(message(page)).toContainText(texte);
    await expect(message(autre)).toBeHidden();
    if (process.env.VUE) await page.screenshot({path: `${process.env.VUE}/fenetre-${lang}.png`});
    await cocher(autre, 0);
    await expect.poll(() => cochees(autre)).toEqual(['ha1']);
    await page.getByRole('button', {name: bouton}).click();
    await expect(page.locator('#ha-body .hpt b')).toHaveText('1/4');
    await expect(message(page)).toBeHidden();
    await cocher(page, 2);
    await expect(message(autre)).toContainText(texte);
    await expect.poll(() => cochees(page)).toEqual(['ha1', 'ha3']);
  });

test('la touche Échap du message reprend aussi la main', async ({page, context}) => {
  await deuxFenetres(page, context);
  await expect(message(page)).toBeVisible();
  const recharge = page.waitForEvent('load');
  await page.keyboard.press('Escape');
  await recharge;
  await expect(message(page)).toBeHidden();
  await cocher(page, 0);
  await expect.poll(() => cochees(page)).toEqual(['ha1']);
});

test('une fenêtre gelée, jamais prévenue, n’écrit pas quand elle se réveille', async ({page, context}) => {
  await page.addInitScript(() => addEventListener('storage', e => e.stopImmediatePropagation(), true));
  const autre = await deuxFenetres(page, context);
  await cocher(autre, 0);
  await expect.poll(() => cochees(autre)).toEqual(['ha1']);
  await cocher(page, 1); // le message n'est pas là : la coche reste sans effet sur les données
  await masquer(page);
  expect(await cochees(autre)).toEqual(['ha1']);
  await revenir(page);
  await expect(page.locator('#ha-body .hpt b')).toHaveText('1/4');
});

test('une fenêtre ouverte en arrière-plan attend d’être vue pour prendre la main', async ({
  page,
  context,
}) => {
  await ouvrir(page, jeu('fr'), {hash: '#habitudes'});
  const autre = await context.newPage();
  await autre.addInitScript(() =>
    Object.defineProperty(document, 'hidden', {value: true, configurable: true}),
  );
  await ouvrir(autre, undefined, {hash: '#habitudes'});
  await autre.evaluate(() => dispatchEvent(new Event('pagehide')));
  await cocher(page, 0);
  await expect.poll(() => cochees(page)).toEqual(['ha1']);
  await expect(message(page)).toBeHidden();
  await masquer(autre, false);
  await expect(autre.locator('#ha-body .hpt b')).toHaveText('1/4');
  await expect(message(page)).toBeVisible();
});

test('stockage plein : le jeton ne peut pas s’écrire, l’application reste utilisable', async ({
  page,
  context,
}) => {
  const autre = await deuxFenetres(page, context);
  await page.addInitScript(() => {
    const ecrire = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) {
      if (k === 'zahrati.fenetre') throw new DOMException('plein', 'QuotaExceededError');
      return ecrire.call(this, k, v);
    };
  });
  await page.getByRole('button', {name: 'Continuer ici'}).click();
  await expect(message(page)).toBeHidden();
  await cocher(page, 0);
  await expect.poll(() => cochees(autre)).toEqual(['ha1']);
});

test('espace parent : ce qui est saisi avant de changer de fenêtre est gardé', async ({page, context}) => {
  await ouvrir(page, jeu('fr'));
  await espaceParent(page, 'habitudes');
  const nom = page.locator('[data-ha="ha1"]').first();
  await nom.fill('Ranger ma chambre');
  await masquer(page); // le parent ouvre l'autre fenêtre
  const autre = await context.newPage();
  await ouvrir(autre, undefined, {hash: '#habitudes'});
  await expect(autre.locator('#ha-body')).toContainText('Ranger ma chambre');
  await cocher(autre, 0);
  await expect.poll(() => cochees(autre)).toEqual(['ha1']);
  await masquer(autre);
  await revenir(page);
  // la tablette repart côté enfant ; l'espace parent, rouvert avec le code, montre la demande de l'enfant
  await expect(page.locator('#v-parent')).toBeHidden();
  await espaceParent(page, 'habitudes');
  await expect(page.locator('#c-pcreq [data-act="ha-valid"]')).toHaveCount(1);
});

test('« Tout effacer » dans une fenêtre : l’autre ne ramène pas les anciennes données', async ({
  page,
  context,
}) => {
  const autre = await deuxFenetres(page, context);
  await espaceParent(autre, 'reglages');
  await autre.click('[data-act="reset"]');
  await autre.click('[data-act="reset-ok"]');
  await expect(autre.locator('#accueil, #ob')).toBeVisible();
  await masquer(page);
  expect((await lire(autre)).kids[0].ok).toBeFalsy();
  await revenir(page);
  await expect(page.locator('#accueil, #ob')).toBeVisible();
});

test('sauvegarde restaurée dans une fenêtre : l’autre la relit au lieu de l’écraser', async ({
  page,
  context,
}) => {
  const autre = await deuxFenetres(page, context);
  await espaceParent(autre, 'reglages');
  await autre.fill('#bk-in', JSON.stringify(famille([enfant('k1', 'Enfant Z')])));
  await autre.click('[data-act="bk-load"]');
  await autre.click('[data-act="bk-load-ok"]');
  await expect.poll(async () => (await lire(autre)).kids[0].s.name).toBe('Enfant Z');
  await masquer(page);
  expect((await lire(autre)).kids[0].s.name).toBe('Enfant Z');
  await revenir(page);
  await onglet(page, 'habitudes');
  expect((await lire(page)).kids[0].s.name).toBe('Enfant Z');
  await versOnglet(page, 'aujourdhui');
});
