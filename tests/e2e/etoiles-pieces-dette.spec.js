// PR D : dette de malus, pièces d'or pour les missions hors liste, récitation sur plusieurs jours.
import {expect, test} from '@playwright/test';
import {enfant, famille, jour, journee, malus} from '../fixtures/jeux.js';
import {espaceParent, lire, malgreLApercu, onglet, ouvrir} from '../support/app.js';

const enDette = lang => {
  const k = enfant('k1', 'Enfant A', {jours: {[jour(19)]: journee()}});
  const fam = {malus: {[k.gid]: {mal0000001: malus('mal0000001', 50)}}};
  return {...famille([k], {fam, mco: {c: 1, u: 1}}), lang};
};
const horsListe = lang => {
  const k = enfant('k1', 'Enfant A', {
    jours: {[jour(19)]: {e: {p: 2}, a: {k: ['voc'], m: 5}, tk: ['h', 'j']}},
  });
  return {...famille([k]), lang};
};

for (const lang of ['fr', 'ar'])
  test(`l’excédent de malus s’affiche comme une dette (${lang})`, async ({page}) => {
    const erreurs = await ouvrir(page, enDette(lang));
    await onglet(page, 'tresor');
    await expect(page.locator('#tr-n')).toHaveText('0');
    await expect(page.locator('#tr-sub')).toContainText('43');
    await expect(page.locator('#tr-mal .dette')).toContainText('43');
    await expect(page.locator('#tr-st .dtb')).toContainText('43');
    // aucune récompense ne peut être demandée tant que la dette n'est pas remboursée
    await expect(page.locator('#tr-rw [data-act="rw-ask"]')).toHaveCount(0);
    expect(erreurs).toEqual([]);
  });

for (const lang of ['fr', 'ar'])
  test(`mission hors liste : des pièces d’or, aucune étoile (${lang})`, async ({page}) => {
    const erreurs = await ouvrir(page, horsListe(lang));
    await onglet(page, 'tresor');
    await expect(page.locator('#tr-n')).toHaveText('0');
    await expect(page.locator('#tr-c')).toHaveText('2');
    await expect(page.locator('#tr-pc')).toContainText('2');
    expect(erreurs).toEqual([]);
  });

for (const lang of ['fr', 'ar'])
  test(`le parent règle les pièces d’une tâche faite hors liste (${lang})`, async ({page}) => {
    await ouvrir(page, horsListe(lang));
    await espaceParent(page, 'plans');
    const ligne = page.locator('#c-tasks .tk').filter({has: page.locator('[data-act="tk-pc"][data-id="e"]')});
    await expect(ligne.locator('output')).toHaveText('1');
    await ligne.locator('[data-act="tk-pc"][data-v="1"]').click();
    await ligne.locator('[data-act="tk-pc"][data-v="1"]').click();
    await expect.poll(async () => (await lire(page)).kids[0].s.pcm).toEqual({e: 3});
    await expect(
      page
        .locator('#c-tasks .tk')
        .filter({has: page.locator('[data-id="e"][data-act="tk-pc"]')})
        .locator('output'),
    ).toHaveText('3');
    // revenir à 1 efface le réglage ; 0 est permis
    // chaque baisse retire des pièces déjà gagnées : elle est d'abord montrée
    const baisser = async () => {
      await page.locator('#c-tasks [data-act="tk-pc"][data-id="e"][data-v="-1"]').click();
      await malgreLApercu(page);
    };
    for (let i = 0; i < 2; i++) await baisser();
    await expect.poll(async () => (await lire(page)).kids[0].s.pcm).toEqual({});
    await baisser();
    await expect.poll(async () => (await lire(page)).kids[0].s.pcm).toEqual({e: 0});
    await onglet(page, 'tresor');
    await expect(page.locator('#tr-c')).toHaveText('1'); // seule l'anglais (1 pièce) reste
  });
