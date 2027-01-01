// Audit du 2026-12-25, constat 3 : sur un réseau lent, la ligne dit « Envoi… » et ses deux boutons attendent.
import {ouvrir} from '../support/app.js';
import {
  connecter,
  enfants,
  ligne,
  ouvrirEnfant,
  ouvrirRubrique,
  serveurParent,
} from '../support/serveur-parent.js';
import {expect, test} from '../support/test.js';

/* La base ne répond à l'envoi d'une réponse que lorsqu'on la libère. */
async function baseLente(page, etat) {
  await serveurParent(page, etat);
  let liberer;
  const attente = new Promise(ok => (liberer = ok));
  await page.route(/\/rest\/v1\/demandes/, async route => {
    if (route.request().method() !== 'POST') return route.fallback();
    const suite = await attente;
    return suite === 'coupure' ? route.abort() : route.fallback();
  });
  return liberer;
}
async function ouvrirLeSuivi(page, lang, etat) {
  const liberer = await baseLente(page, etat);
  const erreurs = await ouvrir(page);
  if (lang === 'ar') await page.locator('label:has([name="ob-lang"][value="ar"])').click();
  await connecter(page);
  await ouvrirEnfant(page);
  return {liberer, erreurs};
}
const copies = () => ({copies: enfants().map(k => ligne(k))});
const rang = (page, type) => page.locator(`#sf-body li[data-type="${type}"]`);

const TEXTES = {
  fr: {envoi: 'Envoi…', valider: 'Valider', refuser: 'Refuser', envoyee: 'Validée, en attente'},
  ar: {envoi: 'جارٍ الإرسال…', valider: 'تأكيد', refuser: 'رفض', envoyee: 'مؤكَّدة، بانتظار'},
};

for (const [lang, T] of Object.entries(TEXTES)) {
  test(`pendant l’envoi, « Envoi… » et deux boutons désactivés, même après un changement d’écran (${lang})`, async ({
    page,
  }) => {
    const {liberer, erreurs} = await ouvrirLeSuivi(page, lang, copies());
    const boutons = rang(page, 'habitude').locator('button');
    await boutons.first().click();
    const enCours = async () => {
      await expect(boutons).toHaveText([T.envoi, T.refuser]);
      await expect(boutons.first()).toBeDisabled();
      await expect(boutons.last()).toBeDisabled();
    };
    await enCours();
    if (process.env.VUE)
      await page.screenshot({path: `${process.env.VUE}/envoi-${lang}.png`, fullPage: true});
    // l'écran se redessine : la ligne attend toujours
    await ouvrirRubrique(page, 'habitudes');
    await enCours();
    // les autres demandes restent ouvertes
    liberer();
    await expect(rang(page, 'habitude')).toContainText(T.envoyee);
    expect(erreurs).toEqual([]);
  });

  test(`réseau coupé pendant l’envoi : les deux boutons reviennent (${lang})`, async ({page}) => {
    const {liberer} = await ouvrirLeSuivi(page, lang, copies());
    const boutons = rang(page, 'habitude').locator('button');
    await boutons.first().click();
    await expect(boutons.first()).toBeDisabled();
    await expect(rang(page, 'conversion').locator('button').first()).toBeEnabled();
    liberer('coupure');
    await expect(boutons).toHaveText([T.valider, T.refuser]);
    await expect(boutons.first()).toBeEnabled();
    await expect(boutons.last()).toBeEnabled();
  });
}

test('les pièces choisies dans la fenêtre : la fenêtre puis la ligne attendent', async ({page}) => {
  const {liberer} = await ouvrirLeSuivi(page, 'fr', copies());
  await rang(page, 'action').locator('button').first().click();
  await page.locator('#sheet [data-act="fa-rep"]').first().click();
  for (const b of await page.locator('#sheet [data-act="fa-rep"]').all()) await expect(b).toBeDisabled();
  liberer();
  await expect(page.locator('#sheet')).toBeHidden();
  await expect(rang(page, 'action')).toContainText('en attente de la tablette');
});
