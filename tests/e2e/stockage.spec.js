// Le stockage de la tablette : ne jamais perdre des données sans le dire.
import {enfant, famille} from '../fixtures/jeux.js';
import {changerLangue, CLE, creerProfil, espaceParent, fermer, lire, ouvrir} from '../support/app.js';
import {expect, test} from '../support/test.js';

const jeu = () => famille([enfant('k1', 'Enfant A')]);
const refuserLEcriture = () => page =>
  page.evaluate(cle => {
    const ecrire = Storage.prototype.setItem;
    window.__reparer = () => (Storage.prototype.setItem = ecrire);
    Storage.prototype.setItem = function (k, v) {
      if (k === cle) throw new DOMException('plein', 'QuotaExceededError');
      return ecrire.call(this, k, v);
    };
  }, CLE);

test('F-01 : un échec d’écriture est affiché, puis le message disparaît', async ({page}) => {
  await ouvrir(page, jeu());
  await expect(page.locator('#alerte')).toBeHidden();
  await refuserLEcriture()(page);
  await page.click('[data-act="e-p"][data-n="1"]');
  await page.locator('#e-b').fill('Cahier');
  await expect(page.locator('#alerte')).toContainText('L’enregistrement ne marche pas');
  await page.evaluate(() => window.__reparer());
  await page.locator('#e-b').fill('Cahier bleu');
  await expect(page.locator('#alerte')).toBeHidden();
});

for (const [cas, abime] of [
  ['JSON tronqué', '{"v":2,"kids":[{"id":"k1"'],
  ['contenu qui n’est pas une sauvegarde', '{"v":2,"kids":[]}'],
]) {
  test(`F-02 : des données illisibles sont mises de côté (${cas})`, async ({page, context}) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await ouvrir(page, abime);
    await expect(page.locator('#alerte')).toContainText('n’ont pas pu être lues');
    await creerProfil(page);
    await expect.poll(async () => (await lire(page)).pin).toBe('1234');
    await page.click('#alerte button');
    await expect(page.locator('#alerte')).toBeHidden();
    await espaceParent(page, 'reglages');
    await page.click('[data-act="bk-illisible"]');
    await expect(page.locator('#toast')).toContainText('copié');
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(abime);
  });
}

test('F-02 : si la mise de côté échoue, l’original n’est pas écrasé', async ({page}) => {
  const abime = '{"v":2,';
  await page.addInitScript(() => {
    const ecrire = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) {
      if (k.startsWith('mesVacances.illisible')) throw new DOMException('plein', 'QuotaExceededError');
      return ecrire.call(this, k, v);
    };
  });
  await ouvrir(page, abime);
  await creerProfil(page);
  await fermer(page);
  await expect(page.locator('#alerte')).toContainText('L’enregistrement ne marche pas');
  expect(await page.evaluate(cle => localStorage.getItem(cle), CLE)).toBe(abime);
});

for (const lang of ['fr', 'ar']) {
  test(`le bandeau d’alerte ne gêne ni les fenêtres ni son propre bouton (${lang})`, async ({page}) => {
    await ouvrir(page, '{"v":2,');
    await creerProfil(page);
    if (lang === 'ar') await changerLangue(page, 'ar');
    await expect(page.locator('#alerte')).toContainText(lang === 'ar' ? 'البيانات' : 'données');
    const debord = await page
      .locator('#alerte button')
      .evaluate(
        b => b.scrollWidth - b.clientWidth + Math.max(0, b.getBoundingClientRect().right - innerWidth),
      );
    expect(debord).toBeLessThanOrEqual(0);
    await espaceParent(page, 'reglages');
    await page.fill('#bk-in', JSON.stringify(jeu()));
    await page.click('[data-act="bk-load"]');
    await page.click('[data-act="bk-load-ok"]', {timeout: 5000});
    await expect(page.locator('#toast')).toBeVisible();
  });
}

/* Premier lancement avec des données abîmées : la fenêtre couvre tout l'écran, l'alerte doit être dedans.
   `click` échoue si un autre élément recouvre le bouton ou s'il est inerte. */
for (const [lang, chemin] of [
  ['fr', 'espace parent, rubrique « Réglages et sauvegarde »'],
  ['ar', 'ركن الوالدين، قسم «الإعدادات والنسخ الاحتياطي»'],
]) {
  const abimees = async page => {
    await page.setViewportSize({width: 390, height: 844});
    await ouvrir(page, '{"v":2,');
    if (lang === 'ar') await page.locator('label:has([name="ob-lang"][value="ar"])').click();
  };
  const bouton = page => page.locator('#alerte button');

  test(`BUG-6 : l’alerte se lit et se ferme dès la première page (${lang})`, async ({page}) => {
    await abimees(page);
    await expect(page.locator('#accueil')).toBeVisible();
    await expect
      .poll(async () => (await page.locator('#alerte').innerText()).replace(/\s/g, ' '))
      .toContain(chemin);
    await expect(page.locator('.choix-b.parent')).toBeInViewport({ratio: 1}); // les deux choix tiennent encore
    await bouton(page).click({timeout: 3000});
    await expect(page.locator('#alerte')).toBeHidden();
    await creerProfil(page);
    await expect(page.locator('#sheet')).toBeHidden();
    expect(
      await page.evaluate(() => Object.keys(localStorage).filter(k => k.includes('illisible')).length),
    ).toBe(1);
  });

  test(`BUG-6 : sur la fiche, le clavier atteint l’alerte ; sans réponse, elle suit l’enfant (${lang})`, async ({
    page,
  }) => {
    await abimees(page);
    await page.click('[data-act="ac-enfant"]');
    await expect(page.getByRole('dialog').getByRole('alert')).toBeVisible(); // lue avec la fenêtre
    await bouton(page).click({trial: true, timeout: 3000});
    await expect(page.locator('#ob-name')).toBeFocused();
    const ecart = () =>
      page.evaluate(() => {
        const [f, a, c] = ['.sh', '#alerte', '#shc'].map(s =>
          document.querySelector(s).getBoundingClientRect(),
        );
        return [a.top - f.top, Math.min(0, c.top - a.bottom)];
      });
    expect(await ecart()).toEqual([0, 0]); // collée au bord de la fenêtre, sans rien recouvrir
    await page.locator('#ob .btn').scrollIntoViewIfNeeded();
    expect((await ecart())[0]).toBe(0); // elle reste en haut pendant le défilement
    for (let i = 0; i < 6 && !(await bouton(page).evaluate(b => b === document.activeElement)); i++)
      await page.keyboard.press('Shift+Tab');
    await expect(bouton(page)).toBeFocused();
    await creerProfil(page);
    await expect(page.locator('.haut #alerte')).toBeVisible();
    await bouton(page).click({timeout: 3000});
    await expect(page.locator('#alerte')).toBeHidden();
  });
}

test('« Moi, le parent » avec des données abîmées : l’alerte revient en haut de la page', async ({page}) => {
  await ouvrir(page, '{"v":2,');
  await page.click('[data-act="fa-ouvrir"]');
  await expect(page.locator('#v-suivi')).toBeVisible();
  await page.click('.haut #alerte button', {timeout: 3000});
  await expect(page.locator('#alerte')).toBeHidden();
});

test('F-01 : dès le premier lancement, un enregistrement impossible est affiché', async ({page}) => {
  await page.addInitScript(cle => {
    const ecrire = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) {
      if (k === cle) throw new DOMException('plein', 'QuotaExceededError');
      return ecrire.call(this, k, v);
    };
  }, CLE);
  await ouvrir(page);
  await expect(page.locator('#alerte')).toBeHidden();
  await creerProfil(page);
  await expect(page.locator('#alerte')).toContainText('L’enregistrement ne marche pas');
});
