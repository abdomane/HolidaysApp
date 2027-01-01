// Aucun texte saisi ou reçu d'une autre tablette ne doit être interprété comme du HTML.
import {AUJOURDHUI, defi, enfant, famille, jour, journee, malus} from '../fixtures/jeux.js';
import {espaceParent, fermer, onglet, ouvrir, rubrique} from '../support/app.js';
import {expect, test} from '../support/test.js';

const IMG = '<img src=x onerror="window.__xss=1">';
const SVG = '"><svg onload="window.__xss=1">';

function jeuHostile() {
  const k = enfant('k1', IMG, {
    jours: {[jour(23)]: journee(), [AUJOURDHUI]: journee()},
    prix: [{id: 'prix000001', t: IMG, v: 5, at: 1}],
    rw: {list: [{id: 'r1', t: IMG, c: 3}], req: [{id: 'q1', t: SVG, c: 3, at: 1}], got: []},
  });
  k.s.cust = {cxx: {t: IMG, ic: 'star', col: 'rose', note: false, k: ''}};
  k.s.tasks = ['h', 'j', 'l', 'e', 'a', 'cxx'];
  const autre = 'GIDAILLEURS1';
  const gids = [k.gid, autre];
  return famille([k, enfant('k2', SVG)], {
    mty: [{id: 'm1', k: '', t: IMG, v: 2}],
    fam: {
      enfants: {[autre]: {p: {n: SVG, g: 'm', th: 'ocean'}, j: {[AUJOURDHUI]: [1, 5, 0]}, u: 1}},
      defis: {
        defihostile1: defi('defihostile1', 'c', gids, {t: IMG, pr: SVG}),
        defihostile2: defi('defihostile2', 'e', gids, {
          t: SVG,
          pr: IMG,
          fin: {at: 1, ok: true, w: gids, cl: []},
        }),
      },
      malus: {[k.gid]: {mal0000001: {...malus('mal0000001', 2), d: AUJOURDHUI, t: IMG}}},
    },
  });
}

test('injection HTML : le texte hostile s’affiche tel quel partout', async ({page}) => {
  const erreurs = await ouvrir(page, jeuHostile());
  const verifier = async lieu => {
    const injecte = await page.evaluate(
      () => window.__xss || document.querySelectorAll('img[src="x"], svg[onload]').length,
    );
    expect(injecte, lieu).toBe(0);
  };
  await verifier('choix de l’enfant');
  await page.locator('.kid').first().click();
  for (const vue of ['aujourdhui', 'hashr', 'jardin', 'tresor', 'defis']) {
    await onglet(page, vue);
    await verifier(vue);
  }
  await espaceParent(page, null);
  for (const rub of ['enfants', 'plans', 'recompenses', 'defis', 'bilan', 'reglages']) {
    await rubrique(page, rub);
    await verifier(`espace parent : ${rub}`);
  }
  for (const [action, rub] of [
    ['df-close', 'defis'],
    ['df-del', 'defis'],
    ['kid-del', 'enfants'],
  ]) {
    await rubrique(page, rub);
    const bouton = page.locator(`#v-parent [data-act="${action}"]`).first();
    if (!(await bouton.count())) continue;
    await bouton.click();
    await verifier(action);
    await fermer(page);
  }
  await expect(page.locator('body')).toContainText('<img src=x');
  expect(erreurs).toEqual([]);
});
