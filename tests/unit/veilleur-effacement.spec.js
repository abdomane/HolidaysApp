// Le veilleur de l'effacement (.github/workflows/veilleur-effacement.yml) : un mot, et un échec s'il n'est pas « ok ».
import {readFileSync} from 'node:fs';
import {expect, test} from '@playwright/test';
import {veiller} from '../../scripts/veilleur-effacement.mjs';

const PROJET = {url: 'https://base.exemple.test', cle: 'cle-publique-inventee'};
const rendre = (statut, corps) => () => new Response(JSON.stringify(corps), {status: statut});
/* Chaque demande reçoit la réponse suivante ; la dernière se répète. Aucune demande ne sort de la machine. */
const essayer = (...reponses) => essayerPour(undefined, ...reponses);
async function essayerPour(fonction, ...reponses) {
  const demandes = [],
    attentes = [];
  const mot = await veiller(PROJET, {
    fonction,
    demander: async (url, options) => {
      demandes.push({url, ...options});
      return reponses[Math.min(demandes.length, reponses.length) - 1]();
    },
    attendre: async ms => attentes.push(ms),
  });
  return {mot, demandes, attentes};
}
const coupure = () => {
  throw new TypeError('fetch failed');
};

test('il rend le mot de la base, demandé une seule fois avec la clé publique, sans compte', async () => {
  const {mot, demandes} = await essayer(rendre(200, 'ok'));
  expect(mot).toBe('ok');
  expect(demandes).toHaveLength(1);
  expect(demandes[0].url).toBe('https://base.exemple.test/rest/v1/rpc/etat_effacement');
  expect(demandes[0].headers.apikey).toBe(PROJET.cle);
  expect(demandes[0].headers.Authorization).toBeUndefined();
  const alerte = await essayer(rendre(200, 'alerte'));
  expect([alerte.mot, alerte.demandes.length], 'une alerte n’est pas redemandée').toEqual(['alerte', 1]);
});

test('une coupure passagère ne fait pas d’alerte', async () => {
  const {mot, attentes} = await essayer(coupure, rendre(503, {}), rendre(200, 'ok'));
  expect(mot).toBe('ok');
  expect(attentes).toHaveLength(2);
});

test('base en pause, fonction absente ou réponse inattendue : « silence », et rien de la réponse', async () => {
  for (const reponse of [
    coupure,
    rendre(540, {message: 'project paused'}),
    rendre(404, {message: 'function not found'}),
    rendre(200, {familles: 3}),
    rendre(200, 'ok, 3 familles'),
    rendre(500, 'ok'),
  ]) {
    const {mot, demandes} = await essayer(reponse);
    expect(mot).toBe('silence');
    expect(demandes).toHaveLength(3);
  }
});

test('la tâche est éteinte par défaut, chaque jour après le passage, et sans secret', () => {
  const tache = readFileSync('.github/workflows/veilleur-effacement.yml', 'utf8');
  expect(tache).toContain("if: vars.VEILLEUR_EFFACEMENT == 'oui'");
  expect(tache).not.toMatch(/secrets\./);
  const [, minute, heure] = tache.match(/cron: '(\d+) (\d+) \* \* \*'/);
  const depuisLePassage = heure * 60 + Number(minute) - (3 * 60 + 17); // 3 h 17 : private.regler_effacement()
  // un passage manqué cette nuit se voit le matin même : le précédent a alors plus de 26 heures
  expect(depuisLePassage).toBeGreaterThan(2 * 60);
});

test('les erreurs de l’application ont leur propre question et leur propre tâche, éteinte par défaut', async () => {
  const {mot, demandes} = await essayerPour('etat_erreurs', rendre(200, 'alerte'));
  expect([mot, demandes[0].url]).toEqual(['alerte', 'https://base.exemple.test/rest/v1/rpc/etat_erreurs']);
  const tache = readFileSync('.github/workflows/veilleur-erreurs.yml', 'utf8');
  expect(tache).toContain("if: vars.VEILLEUR_ERREURS == 'oui'");
  expect(tache).toContain('run: node scripts/veilleur-effacement.mjs etat_erreurs');
  expect(tache).not.toMatch(/secrets\./);
  // une fois par jour : l'alerte ne dure qu'un jour, elle serait manquée ou répétée autrement
  expect(tache.match(/cron:/g)).toHaveLength(1);
  expect(tache).toMatch(/cron: '\d+ \d+ \* \* \*'/);
});
