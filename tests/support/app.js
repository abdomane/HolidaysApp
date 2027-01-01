// Pilotage de l'application comme le ferait un parent ou un enfant.
import {expect} from '@playwright/test';
import {AUJOURDHUI} from '../fixtures/jeux.js';

export const CLE = 'mesVacances.v2';
export const PIN = '1234';

function decalerLaDate(depart) {
  const Reelle = Date;
  const ecart = depart - Reelle.now();
  window.Date = class extends Reelle {
    constructor(...args) {
      if (args.length) super(...args);
      else super(Reelle.now() + ecart);
    }
    static now() {
      return Reelle.now() + ecart;
    }
  };
}

// Ouvre l'application à une date fixe, avec éventuellement des données déjà enregistrées.
export async function ouvrir(page, donnees, {horlogeQuiAvance = false, hash = ''} = {}) {
  const erreurs = [];
  page.on('pageerror', e => erreurs.push(e.message));
  await page.setViewportSize({width: 390, height: 844});
  const maintenant = new Date(`${AUJOURDHUI}T12:00:00+01:00`);
  // La synchronisation compare des horodatages : entre tablettes, le temps doit avancer.
  // On décale seulement la date ; les minuteries et les animations restent réelles.
  if (horlogeQuiAvance) await page.addInitScript(decalerLaDate, maintenant.getTime());
  else await page.clock.setFixedTime(maintenant);
  if (donnees !== undefined) {
    const brut = typeof donnees === 'string' ? donnees : JSON.stringify(donnees);
    await page.addInitScript(
      ([cle, valeur]) => {
        if (sessionStorage.getItem('amorce')) return;
        localStorage.setItem(cle, valeur);
        sessionStorage.setItem('amorce', '1');
      },
      [CLE, brut],
    );
  }
  await page.goto(`/index.html${hash}`);
  return erreurs;
}

/* L'horloge arrêtée avance d'une minute : en deçà, un retour dans l'application n'échange pas de nouveau. */
export const uneMinutePlusTard = page =>
  page.evaluate(() => Date.now()).then(t => page.clock.setFixedTime(new Date(t + 61000)));

export const lire = page => page.evaluate(cle => JSON.parse(localStorage.getItem(cle)), CLE);

export async function fermer(page) {
  const feuille = page.locator('#sheet');
  if (await feuille.isVisible()) {
    const bouton = page.locator('#shc [data-act="close"]');
    if (await bouton.count()) await bouton.first().click();
    else await page.keyboard.press('Escape');
    await expect(feuille).toBeHidden();
  }
}

// La sourate est dans le Jardin ; l'espace parent s'ouvre par le rond, puis « Parent ».
export async function versOnglet(page, vue) {
  if (vue === 'parent') {
    if (await page.locator('#v-parent').isVisible()) return; // on y est déjà
    if (!(await page.locator('.qui').isVisible())) await page.click('#havb');
    await page.click('.qui [data-act="parent"]');
    return;
  }
  // l'espace parent n'a pas la barre du bas : on rend d'abord la tablette, à l'enfant qui était affiché
  if (await page.locator('#v-parent').isVisible()) {
    const {cur} = await lire(page);
    await page.click('#rendre');
    if (await page.locator('.qui').isVisible()) await page.click(`.qui [data-id="${cur}"]`);
  }
  await page.click(`.tabs [data-v="${vue === 'hashr' ? 'jardin' : vue}"]`);
  if (vue === 'hashr') await page.click('#duo [data-v="hashr"]');
}

export const onglet = async (page, vue) => {
  await fermer(page);
  await versOnglet(page, vue);
  await expect(page.locator(`#v-${vue}`)).toBeVisible();
};

/* La langue se choisit dans la page « Qui utilise la tablette ? », ouverte par le rond de l'enfant. */
export async function changerLangue(page, langue) {
  await page.click('#havb');
  await page.click(`.qui [data-act="qlang"][data-v="${langue}"]`);
  await expect(page.locator('html')).toHaveAttribute('lang', langue);
  await page.keyboard.press('Escape');
  await expect(page.locator('#sheet')).toBeHidden();
}

// Les félicitations s'ouvrent avec un léger délai : on les attend avant de fermer.
export async function fermerFelicitations(page) {
  await expect(page.locator('#sheet')).toBeVisible();
  await fermer(page);
}

export async function composer(page, code = PIN) {
  for (const chiffre of code) await page.click(`[data-act="kp"][data-k="${chiffre}"]`);
}

/* Déverrouille l'espace parent puis ouvre une rubrique (par défaut « enfants »). */
export async function espaceParent(page, id = 'enfants') {
  await fermer(page);
  await versOnglet(page, 'parent');
  const clavier = page.locator('[data-act="kp"]').first();
  await expect(page.locator('[data-act="kp"][data-k="1"]:visible, #v-parent:visible')).toBeVisible();
  if (await clavier.isVisible()) await composer(page);
  await expect(page.locator('#v-parent')).toBeVisible();
  if (id) await rubrique(page, id);
}

/* Un réglage qui fait perdre quelque chose montre l'aperçu « avant → après » : on l'enregistre quand même. */
export async function malgreLApercu(page) {
  await page.click('[data-act="apercu-ok"]');
  await expect(page.locator('#sheet')).toBeHidden();
}

/* Au premier lancement, l'écran demande qui tient l'appareil avant de montrer la fiche de l'enfant. */
export async function choisirEnfant(page) {
  await expect(page.locator('#accueil, #ob')).toBeVisible();
  const moitie = page.locator('[data-act="ac-enfant"]');
  if (await moitie.isVisible()) await moitie.click();
  await expect(page.locator('#ob')).toBeVisible();
}

export async function creerProfil(page, {nom = 'Enfant A', code = PIN} = {}) {
  await choisirEnfant(page);
  await page.fill('#ob-name', nom);
  await page.fill('#ob-pin', code);
  await page.fill('#ob-pin2', code);
  await page.click('#ob button[type=submit]');
  await choisirProgramme(page);
}

/* L'étape « Son programme » : par défaut les cinq missions, Al-Hashr (1 à 24) et le Juz Amma. */
export const LES_CINQ = ['h', 'j', 'l', 'e', 'a'];
export const mission = (page, id) => page.locator(`#pg [data-act="pg-tk"][data-id="${id}"]`);
export async function choisirProgramme(page, missions = LES_CINQ) {
  await expect(page.locator('#pg')).toBeVisible();
  for (const id of missions) await mission(page, id).click();
  if (missions.includes('h')) {
    await page.selectOption('#pg-s', '59');
    await page.fill('#pg-b', '24');
  }
  if (missions.includes('j')) await page.click('#pg [data-act="pg-juz"][data-k="30"]');
  await page.click('#pg button[type=submit]');
  await expect(page.locator('#sheet')).toBeHidden();
}

/* Ouvre une rubrique de l'espace parent (enfants, plans, recompenses, habitudes, actions, defis, bilan, reglages). */
export async function rubrique(page, id) {
  const bouton = page.locator(`#pnav [data-v="${id}"]`);
  // Sinon on revient à l'accueil ; les rubriques d'un enfant sont derrière sa carte.
  const accueil = page.locator('#v-parent.accueil');
  for (let n = 0; n < 2 && !(await bouton.isVisible()) && !(await accueil.count()); n++)
    await page.click('#pback');
  if (!(await bouton.isVisible())) await page.click('#pnav .pkc.on');
  // sur grand écran, la carte de l'enfant ouvre déjà sa première rubrique
  if ((await bouton.getAttribute('aria-current')) !== 'page') await bouton.click();
  await expect(page.locator(`#pnav [data-v="${id}"]`)).toHaveAttribute('aria-current', 'page');
}
