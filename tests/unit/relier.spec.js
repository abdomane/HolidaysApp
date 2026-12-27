// Fonction du serveur « relier-tablette » : un code donné par un parent crée le compte de la tablette.
// Le client d'administration Supabase est simulé ; les règles de la base ont leurs tests pgTAP.
import {test, expect} from '@playwright/test';
import {createHash} from 'node:crypto';
import {traiter} from '../../supabase/functions/relier-tablette/traiter.js';

const ORIGINE = 'https://zahrati.app';
const ANCIENNE = 'https://abdomane.github.io'; // le temps du déménagement (ADR 0006)
const CODE = 'ABCDEFGHJKMN';
const empreinte = t => createHash('sha256').update(t).digest('hex');

// « pannes » : {étape: message d'erreur} ; « famille » : null si le code est refusé
function faux({famille = 'famille-1', pannes = {}} = {}) {
  const appels = [];
  let comptes = 0;
  return {
    appels,
    noms: () => appels.map(a => a[0]),
    rpc: async (nom, args) => {
      appels.push([nom, args]);
      if (pannes[nom]) return {data: null, error: {message: pannes[nom]}};
      return {data: nom === 'consommer_invitation' ? famille : 'appareil-1', error: null};
    },
    auth: {
      admin: {
        createUser: async args => {
          appels.push(['createUser', args]);
          if (pannes.createUser) return {data: {user: null}, error: {message: pannes.createUser}};
          return {data: {user: {id: `compte-${++comptes}`}}, error: null};
        },
        deleteUser: async id => {
          appels.push(['deleteUser', id]);
          return {error: null};
        },
      },
    },
  };
}

const demander = async (admin, corps, {methode = 'POST', origine = ORIGINE} = {}) => {
  const r = await traiter(
    new Request('http://serveur.test/functions/v1/relier-tablette', {
      method: methode,
      headers: {origin: origine},
      body: methode === 'POST' ? (typeof corps === 'string' ? corps : JSON.stringify(corps)) : undefined,
    }),
    {admin: () => admin, journal: () => {}},
  );
  const texte = await r.text();
  return {statut: r.status, entetes: r.headers, texte, corps: texte ? JSON.parse(texte) : null};
};

test('l’adresse d’essai est autorisée sur le projet de test, jamais en production', async () => {
  const {originesPour} = await import('../../supabase/functions/relier-tablette/traiter.js');
  const {PROJETS} = await import('../../src/sync/supabase/projets.js');
  const essai = 'https://dev.holidaysapp-dev.pages.dev';
  expect(originesPour(PROJETS.test.url)).toEqual([ORIGINE, ANCIENNE, essai]);
  for (const url of [PROJETS.production.url, '', undefined, `${PROJETS.test.url}.exemple.invalid`])
    expect(originesPour(url), String(url)).toEqual([ORIGINE, ANCIENNE]);

  const permise = async (origine, url) => {
    const r = await traiter(
      new Request('https://exemple.invalid', {method: 'OPTIONS', headers: {origin: origine}}),
      {
        admin: faux(),
        origines: originesPour(url),
      },
    );
    return r.headers.get('access-control-allow-origin');
  };
  expect(await permise(essai, PROJETS.test.url)).toBe(essai);
  expect(await permise(ORIGINE, PROJETS.test.url)).toBe(ORIGINE);
  expect(await permise(essai, PROJETS.production.url)).toBeNull();
  expect(await permise('https://autre.holidaysapp-dev.pages.dev', PROJETS.test.url)).toBeNull();
});

test('seule l’origine de l’application est autorisée par le navigateur', async () => {
  const autorisee = await demander(faux(), undefined, {methode: 'OPTIONS'});
  const autre = await demander(faux(), undefined, {methode: 'OPTIONS', origine: 'https://exemple.invalid'});
  expect([autorisee.statut, autorisee.entetes.get('access-control-allow-origin')]).toEqual([204, ORIGINE]);
  expect(autre.entetes.get('access-control-allow-origin')).toBe(null);
});

test('une autre méthode que POST est refusée', async () => {
  const admin = faux();
  expect((await demander(admin, undefined, {methode: 'GET'})).statut).toBe(405);
  expect(admin.appels).toEqual([]);
});

const MAL_FORMEES = {
  'pas du JSON': 'bonjour',
  'JSON qui n’est pas un objet': 'null',
  'sans code': {enfants: ['enfantA1']},
  'code trop court': {code: 'ABCD', enfants: ['enfantA1']},
  'code avec des lettres exclues': {code: 'ABCDEFGHJKM0', enfants: ['enfantA1']},
  'sans enfant': {code: CODE, enfants: []},
  'enfants qui n’est pas une liste': {code: CODE, enfants: 'enfantA1'},
  'trop d’enfants': {code: CODE, enfants: Array.from({length: 9}, (_, i) => `enfant${i}`)},
  'identifiant mal formé': {code: CODE, enfants: ['a b']},
  'enfant en double': {code: CODE, enfants: ['enfantA1', 'enfantA1']},
  'nom trop long': {code: CODE, enfants: ['enfantA1'], nom: 'x'.repeat(41)},
};
for (const [cas, corps] of Object.entries(MAL_FORMEES)) {
  test(`demande mal formée (${cas}) : refusée sans toucher au code`, async () => {
    const admin = faux();
    expect((await demander(admin, corps)).statut).toBe(400);
    expect(admin.appels).toEqual([]);
  });
}

test('le code tapé avec des tirets, des espaces et en minuscules est compris', async () => {
  const admin = faux();
  await demander(admin, {code: ' abcd-efgh jkmn ', enfants: ['enfantA1']});
  expect(admin.appels[0]).toEqual(['consommer_invitation', {p_empreinte: empreinte(CODE)}]);
});

test('un code refusé ne crée aucun compte', async () => {
  const admin = faux({famille: null});
  expect((await demander(admin, {code: CODE, enfants: ['enfantA1']})).statut).toBe(403);
  expect(admin.noms()).toEqual(['consommer_invitation']);
});

test('un code valable crée le compte et rattache la tablette', async () => {
  const admin = faux();
  const r = await demander(admin, {code: CODE, enfants: ['enfantA1', 'enfantA2'], nom: ' Salon '});
  const [, compte] = admin.appels[1];
  expect(r.statut).toBe(200);
  expect(r.entetes.get('access-control-allow-origin')).toBe(ORIGINE);
  expect(r.entetes.get('cache-control')).toBe('no-store');
  expect(r.corps).toEqual({
    email: compte.email,
    motDePasse: compte.password,
    famille: 'famille-1',
    appareil: 'appareil-1',
  });
  expect(compte.email).toMatch(/^tablette-[0-9a-f-]{36}@tablettes\.invalid$/);
  expect([compte.email_confirm, compte.password.length >= 32]).toEqual([true, true]);
  expect(admin.appels[2]).toEqual([
    'relier_appareil',
    {
      p_empreinte: empreinte(CODE),
      p_compte: 'compte-1',
      p_nom: 'Salon',
      p_enfants: ['enfantA1', 'enfantA2'],
    },
  ]);
});

test('deux tablettes n’ont ni la même adresse ni le même mot de passe', async () => {
  const a = await demander(faux(), {code: CODE, enfants: ['enfantA1']});
  const b = await demander(faux(), {code: CODE, enfants: ['enfantA1']});
  expect(a.corps.email).not.toBe(b.corps.email);
  expect(a.corps.motDePasse).not.toBe(b.corps.motDePasse);
});

test('si le rattachement échoue, le compte créé est supprimé et rien d’interne ne sort', async () => {
  const admin = faux({pannes: {relier_appareil: 'detail interne'}});
  const r = await demander(admin, {code: CODE, enfants: ['enfantA1']});
  expect(r.statut).toBe(500);
  expect(admin.appels.at(-1)).toEqual(['deleteUser', 'compte-1']);
  expect(r.texte).not.toContain('interne');
});

for (const etape of ['consommer_invitation', 'createUser']) {
  test(`une panne à l’étape ${etape} répond 500 sans détail`, async () => {
    const admin = faux({pannes: {[etape]: 'detail interne'}});
    const r = await demander(admin, {code: CODE, enfants: ['enfantA1']});
    expect(r.statut).toBe(500);
    expect(r.texte).not.toContain('interne');
    expect(admin.noms()).not.toContain('relier_appareil');
  });
}
