// Tablette reliée : les plans de vacances partent en ligne, et reviennent quand un parent les a changés.
import {AUJOURDHUI, enfant, famille, journee} from '../fixtures/jeux.js';
import {espaceParent, lire, ouvrir, rubrique, uneMinutePlusTard} from '../support/app.js';
import {fauxReglages} from '../support/faux-reglages.js';
import {expect, test} from '../support/test.js';

const SERVEUR = 'https://blsocgfhkxlgkjtrpirz.supabase.co/**';
const ENTETES = {'access-control-allow-origin': '*', 'access-control-allow-headers': '*'};
const COMPTE = {email: 'tablette@tablettes.invalid', motDePasse: 'secret', famille: 'f1', appareil: 'a1'};
const GID = 'GIDTEST000k1';

/* Supabase simulé : la liaison, les réponses des parents (aucune) et la table des réglages. */
async function serveur(page, reglages) {
  await page.route(SERVEUR, route => {
    const q = route.request();
    const repondre = (status, json) => route.fulfill({status, headers: ENTETES, json});
    if (q.method() === 'OPTIONS') return route.fulfill({status: 204, headers: ENTETES});
    const chemin = new URL(q.url()).pathname;
    if (chemin.endsWith('/relier-tablette')) return repondre(200, COMPTE);
    if (chemin.endsWith('/token'))
      return repondre(200, {access_token: 'acces', refresh_token: 'suite', expires_in: 3600});
    if (chemin.endsWith('/demandes')) return repondre(200, []);
    if (chemin.endsWith('/reglages')) {
      const r = reglages.repondre(q.method(), q.url(), q.postDataJSON());
      return repondre(r.statut, r.donnees);
    }
    return route.fulfill({status: 204, headers: ENTETES});
  });
}
async function relier(page) {
  await page.fill('#rl-code', 'ABCDEFGH2345');
  await page.click('[data-act="rl-go"]');
}
const revenir = async page => {
  await uneMinutePlusTard(page);
  await page.evaluate(() => dispatchEvent(new Event('online')));
};
const plans = f => f.lignes.filter(l => l.genre === 'plan');

for (const [lang, nom, croisee] of [
  ['fr', 'Vacances d’hiver', 'pas envoyé, dates croisées.'],
  ['ar', 'عطلة الشتاء', 'لم تُرسَل، التواريخ متقاطعة.'],
]) {
  test(`un plan changé sur le téléphone arrive sur la tablette, journée comprise (${lang})`, async ({
    page,
  }) => {
    const reglages = fauxReglages('tablette');
    await serveur(page, reglages);
    const kid0 = enfant('k1', 'Enfant A', {jours: {[AUJOURDHUI]: journee()}});
    const erreurs = await ouvrir(page, famille([kid0], {lang}));
    await espaceParent(page);
    await relier(page);
    await expect.poll(() => plans(reglages)).toHaveLength(1);
    const [ligne] = plans(reglages);
    expect(ligne.contenu).toMatchObject({start: '2026-12-19', end: '2027-01-03', goal: 3});

    // le parent renomme le plan et demande 5 histoires par jour
    Object.assign(ligne, {
      version: ligne.version + 1,
      contenu: {...ligne.contenu, t: 'Vacances d’hiver', ta: 'عطلة الشتاء', goal: 5},
    });
    /* le signal « de retour » est répété : un envoi en cours ferait ignorer le premier */
    await expect
      .poll(async () => {
        await revenir(page);
        return (await lire(page)).kids[0].s.goal;
      })
      .toBe(5);
    const kid = (await lire(page)).kids[0];
    expect(kid.s.t).toBe('Vacances d’hiver');
    expect(kid.d[AUJOURDHUI].goal).toBe(5);
    await rubrique(page, 'plans');
    await expect(page.locator('#c-plans .plrow b')).toHaveText(nom);
    expect(erreurs).toEqual([]);
  });

  test(`deux plans aux mêmes dates : les deux restent, le refus se dit (${lang})`, async ({page}) => {
    // un plan créé depuis le téléphone avant que la tablette ait envoyé le sien
    const reglages = fauxReglages('tablette', [
      {
        enfant_gid: GID,
        genre: 'plan',
        local_id: 'plandutel001',
        contenu: {
          t: 'Depuis le téléphone',
          ta: 'من الهاتف',
          start: '2026-12-21',
          end: '2026-12-28',
          per: 3,
          cdl: 2,
          goal: 3,
          tasks: ['h', 'j', 'l'],
          cust: {},
          pcm: {},
          types: {},
          mem: {n: 112, a: 1, b: 4},
          rev: {auto: true, t: '', j: [], l: [112, 113, 114]},
        },
        actif: true,
        version: 1,
        modifie_le: '2026-12-24T09:00:00.000Z',
        modifie_depuis: 'parent',
      },
    ]);
    await serveur(page, reglages);
    const erreurs = await ouvrir(page, famille([enfant('k1', 'Enfant A')], {lang}));
    await espaceParent(page);
    await relier(page);
    await expect.poll(async () => (await lire(page)).kids[0].pl?.length).toBe(1);
    await rubrique(page, 'plans');
    await expect(page.locator('#c-plans .plrow')).toHaveCount(2);
    await expect(page.locator('#c-listes')).toContainText(croisee);
    expect(plans(reglages)).toHaveLength(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    if (process.env.VUE) await page.screenshot({path: `${process.env.VUE}/plans-tablette-${lang}.png`});
    expect(erreurs).toEqual([]);
  });
}
