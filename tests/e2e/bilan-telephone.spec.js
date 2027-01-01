// Le téléphone du parent : le bilan d'un enfant, le même que sur la tablette.
import {copieEnfant} from '../../src/core/copie.js';
import {defi, enfant, famille, jour, journee, malus} from '../fixtures/jeux.js';
import {espaceParent, ouvrir} from '../support/app.js';
import {
  connecter,
  enfants,
  ligne,
  ouvrirEnfant,
  ouvrirRubrique,
  serveurParent,
} from '../support/serveur-parent.js';
import {expect, surveiller, test} from '../support/test.js';

const deborde = page => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
const carte = page => page.locator('#sf-body #c-bil');
const lirePressePapiers = page => page.evaluate(() => navigator.clipboard.readText());

/* Un enfant avec des notes, un malus et une compétition terminée (un autre participant reste anonyme). */
function fabrique(noms) {
  const kid = enfants(noms)[0];
  kid.d[jour(22)] = journee({pages: 2});
  const fam = {
    malus: {[kid.gid]: {mal0000001: malus('mal0000001', 3)}},
    defis: {
      defiessai001: defi('defiessai001', 'c', [kid.gid, 'GIDAUTRE0001'], {
        fin: {
          at: 1,
          ok: 0,
          w: [kid.gid],
          cl: [
            [kid.gid, 0.8, 4],
            ['GIDAUTRE0001', 0.5, 2],
          ],
        },
      }),
    },
  };
  return {kid, fam};
}

async function ouvrirBilan(page, {kid, fam}) {
  await serveurParent(page, {copies: [ligneAvec(kid, fam)]});
  const erreurs = await ouvrir(page);
  await connecter(page);
  await ouvrirEnfant(page);
  await ouvrirRubrique(page, 'bilan');
  return erreurs;
}
const ligneAvec = (kid, fam) => ligne(kid, {contenu: copieContenu(kid, fam)});
const MCO = {c: 1, u: 1}; // les malus comptent en entier
const copieContenu = (kid, fam) => copieEnfant(kid, {fam, mty: [], mco: MCO}).contenu;

test('le bilan du téléphone reprend celui de la tablette, et se copie', async ({page, context, browser}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const donnees = fabrique();
  const erreurs = await ouvrirBilan(page, donnees);
  await expect(page.locator('#sf-h')).toHaveText('Bilan');
  await expect(page.locator('#sf-s')).toHaveText('Enfant A');
  await expect(carte(page).locator('h2')).toHaveText('Bilan de Enfant A');
  await expect(carte(page)).toContainText('Vacances de Noël · du sam. 19 déc.');
  await expect(carte(page)).toContainText('Motif −3');
  await expect(carte(page).locator('.pf').first()).toContainText('versets mémorisés');
  expect(await deborde(page)).toBeLessThanOrEqual(0);
  const figures = await carte(page).locator('.pf').allInnerTexts();
  await carte(page).locator('[data-act="bilan-copy"]').click();
  await expect(page.locator('#toast')).toContainText('Bilan copié');
  const telephone = await lirePressePapiers(page);
  expect(telephone).toContain('Malus : 1, soit −3 étoiles');
  expect(telephone).toMatch(/Défi defiessai001 : 80\s%/);

  const autre = await browser.newContext({permissions: ['clipboard-read', 'clipboard-write']});
  await surveiller(autre);
  const tablette = await autre.newPage();
  await ouvrir(tablette, famille([donnees.kid], {fam: donnees.fam, mco: MCO}));
  await espaceParent(tablette, 'bilan');
  expect(await tablette.locator('#c-bil .pf').allInnerTexts()).toEqual(figures);
  await tablette.click('[data-act="bilan-copy"]');
  await expect(tablette.locator('#toast')).toContainText('Bilan copié');
  const surTablette = await lirePressePapiers(tablette);
  // seul le rang d'une compétition manque au téléphone, qui n'a que le score de son enfant
  expect(telephone).toBe(surTablette.replace(/1re sur 2 \((80\s%)\)/, '$1'));
  await autre.close();
  expect(erreurs).toEqual([]);
});

test('en arabe : le bilan se lit de droite à gauche et se copie', async ({page, context}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const donnees = fabrique(['سلمى', 'يونس']);
  donnees.fam.malus[donnees.kid.gid].mal0000001.t = 'تأخر';
  donnees.fam.defis.defiessai001.t = 'تحدي';
  donnees.kid.s.cust.csport.t = 'رياضة';
  donnees.kid.d = {[jour(23)]: {...journee({anglais: false, pages: 0}), l: []}};
  await serveurParent(page, {copies: [ligneAvec(donnees.kid, donnees.fam)]});
  const erreurs = await ouvrir(page);
  await page.locator('label:has([name="ob-lang"][value="ar"])').click();
  await connecter(page);
  await ouvrirEnfant(page);
  await ouvrirRubrique(page, 'bilan');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.locator('#sf-h')).toHaveText('الحصيلة');
  await expect(carte(page).locator('h2')).toHaveText('حصيلة سلمى');
  await expect(carte(page)).toContainText('عطلة الشتاء');
  await expect(carte(page)).not.toContainText(/[a-zà-ÿ]{3,}/i);
  expect(await deborde(page)).toBeLessThanOrEqual(0);
  await carte(page).locator('[data-act="bilan-copy"]').click();
  await expect(page.locator('#toast')).toContainText('تم نسخ الحصيلة');
  expect(await lirePressePapiers(page)).toContain('الخصومات: 1');
  expect(erreurs).toEqual([]);
});

test('sur grand écran, le bilan s’ouvre à côté de la liste', async ({page}) => {
  await serveurParent(page, {copies: [ligne(enfant('k1', 'Enfant A'))]});
  await ouvrir(page);
  await page.setViewportSize({width: 1024, height: 768});
  await connecter(page);
  await ouvrirRubrique(page, 'bilan');
  await expect(carte(page)).toBeVisible();
  await expect(page.locator('#sf-h')).toHaveText('Bilan · Enfant A');
  expect(await deborde(page)).toBeLessThanOrEqual(0);
});
