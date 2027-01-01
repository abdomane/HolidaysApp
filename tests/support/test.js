// Le `test` de tous les tests du navigateur : il échoue si le navigateur signale un refus de la politique de sécurité
// (CSP, scripts/entetes.mjs). Un écran qui perd un script, une image ou une adresse se voit ainsi tout de suite.
import {expect, test as base} from '@playwright/test';

export {expect};

/* Les refus signalés pendant le test en cours (un test à la fois par processus). */
const refus = [];

/* Pour un contexte ouvert par le test lui-même (browser.newContext). */
export async function surveiller(contexte) {
  await contexte.exposeBinding('__refusCSP', (_, r) => refus.push(r));
  await contexte.addInitScript(() =>
    addEventListener('securitypolicyviolation', e =>
      window.__refusCSP(`${e.violatedDirective} : ${e.blockedURI || e.sourceFile}`),
    ),
  );
}

export const test = base.extend({
  /* pour un test qui provoque exprès des refus : il lit alors la liste `refusCSP` lui-même */
  refusAttendus: [false, {option: true}],
  refusCSP: [
    async ({refusAttendus}, use) => {
      refus.length = 0;
      await use(refus);
      if (!refusAttendus) expect(refus, 'refus de la politique de sécurité (CSP)').toEqual([]);
    },
    {auto: true},
  ],
  context: async ({context}, use) => {
    await surveiller(context);
    await use(context);
  },
});
