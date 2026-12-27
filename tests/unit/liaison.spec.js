// Relier une tablette au compte d'un parent, côté tablette : le code tapé, la liaison gardée, et les pannes.
import {expect, test} from '@playwright/test';

const PROJET = {url: 'https://essai.supabase.co', cle: 'sb_publishable_essai'};
const CODE = 'ABCDEFGH2345';
const charger = () => import('../../src/sync/supabase/liaison.js');

function coffre() {
  const m = new Map();
  return {
    getItem: k => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: k => m.delete(k),
    cles: () => [...m.keys()],
    tout: () => [...m.values()].join(),
  };
}
const reponse = (statut, corps) =>
  new Response(corps === undefined ? null : JSON.stringify(corps), {status: statut});
const coupure = () => {
  throw new TypeError('Failed to fetch');
};
const COMPTE = {
  email: 'tablette-essai@tablettes.invalid',
  motDePasse: 'mot-de-passe-secret',
  famille: 'famille-essai',
  appareil: 'appareil-essai',
};
const JETONS = {access_token: 'acces1', refresh_token: 'suite1', expires_in: 3600};

/* Un faux serveur : `fonction` et `jetons` répondent à la liaison et à la connexion. */
async function monter({
  fonction = () => reponse(200, COMPTE),
  jetons = () => reponse(200, JETONS),
  boite = coffre(),
} = {}) {
  const {liaison} = await charger();
  const demandes = [];
  const l = liaison(PROJET, {
    coffre: () => boite,
    maintenant: () => Date.UTC(2026, 11, 22),
    demander: async (url, options) => {
      const d = {
        url: url.replace(PROJET.url, ''),
        ...options,
        corps: options.body && JSON.parse(options.body),
      };
      demandes.push(d);
      if (d.url.startsWith('/functions/')) return fonction();
      if (d.url.startsWith('/auth/v1/token')) return jetons();
      return reponse(204);
    },
  });
  return {l, demandes, boite};
}

test('le code se tape en minuscules, avec des espaces ou des tirets', async () => {
  const {lireCode} = await charger();
  expect(lireCode(' abcd-efgh 2345 ')).toBe(CODE);
  for (const faux of ['', null, 'ABCD', `${CODE}A`, 'ABCDEFGH234O', 'ABCDEFGH2341', 'ABCDEFGH234é'])
    expect(lireCode(faux), String(faux)).toBe('');
});

test('relier : la tablette est connectée, et la liaison gardée sans mot de passe', async () => {
  const {l, demandes, boite} = await monter();
  expect(l.etat()).toBe(null);
  expect(await l.relier(CODE, ['enfantA', 'enfantB'])).toEqual({ok: true});
  expect(demandes[0].url).toBe('/functions/v1/relier-tablette');
  expect(demandes[0].corps).toEqual({code: CODE, enfants: ['enfantA', 'enfantB']});
  expect(l.etat()).toEqual({
    valide: true,
    famille: 'famille-essai',
    appareil: 'appareil-essai',
    enfants: ['enfantA', 'enfantB'],
    le: '2026-12-22T00:00:00.000Z',
  });
  expect(boite.tout()).not.toContain(COMPTE.motDePasse);
  expect(boite.tout()).not.toContain(CODE);
});

test('chaque refus a sa raison, et ne laisse aucune liaison', async () => {
  const cas = [
    ['code', {fonction: () => reponse(403, {erreur: 'code'})}],
    ['serveur', {fonction: () => reponse(500, {erreur: 'serveur'})}],
    ['serveur', {fonction: () => reponse(200, {})}],
    ['reseau', {fonction: coupure}],
    ['connexion', {jetons: () => reponse(500)}],
  ];
  for (const [raison, serveur] of cas) {
    const {l, boite} = await monter(serveur);
    expect(await l.relier(CODE, ['enfantA'])).toEqual({ok: false, raison});
    expect(l.etat()).toBe(null);
    expect(boite.cles()).toEqual([]);
  }
});

test('le code étant brûlé, une coupure pendant la connexion est retentée une fois', async () => {
  let essais = 0;
  const {l} = await monter({jetons: () => (++essais === 1 ? coupure() : reponse(200, JETONS))});
  expect(await l.relier(CODE, ['enfantA'])).toEqual({ok: true});
  expect(essais).toBe(2);
});

test('si la liaison ne peut pas être enregistrée, la tablette ne reste pas connectée', async () => {
  const boite = coffre();
  const ecrire = boite.setItem;
  boite.setItem = (k, v) => {
    if (k === 'mesVacances.liaison') throw new Error('plein');
    ecrire(k, v);
  };
  const {l} = await monter({boite});
  expect(await l.relier(CODE, ['enfantA'])).toEqual({ok: false, raison: 'connexion'});
  expect(boite.cles()).toEqual([]);
});

test('une ancienne session est fermée avant de relier : la fonction n’en reçoit pas', async () => {
  const {l, demandes} = await monter();
  await l.relier(CODE, ['enfantA']);
  await l.relier(CODE, ['enfantB']);
  const appels = demandes.filter(d => d.url.startsWith('/functions/'));
  expect(appels).toHaveLength(2);
  for (const a of appels) expect(a.headers.Authorization).toBeUndefined();
  expect(l.etat().enfants).toEqual(['enfantB']);
});

test('session perdue : la liaison est signalée comme n’étant plus valable', async () => {
  const {l, boite} = await monter();
  await l.relier(CODE, ['enfantA']);
  boite.removeItem('mesVacances.supabase');
  expect(l.etat().valide).toBe(false);
});

test('la copie part au nom de la famille et de la tablette, et remplace la précédente', async () => {
  const {l, demandes} = await monter();
  await l.relier(CODE, ['enfantA']);
  const copie = {enfant_gid: 'enfantA', version_format: 3, contenu: {}};
  expect((await l.envoyer(copie)).ok).toBe(true);
  const d = demandes.at(-1);
  expect(d.url).toBe('/rest/v1/copies?on_conflict=famille_id,enfant_gid');
  expect(d.headers.Prefer).toContain('resolution=merge-duplicates');
  expect(d.headers.Authorization).toBe('Bearer acces1');
  expect(d.corps).toEqual({...copie, famille_id: 'famille-essai', appareil_id: 'appareil-essai'});
  // déliée entre-temps : rien ne part
  await l.delier();
  const avant = demandes.length;
  expect((await l.envoyer(copie)).ok).toBe(false);
  expect(demandes).toHaveLength(avant);
});

test('délier efface tout', async () => {
  const {l, boite} = await monter();
  await l.relier(CODE, ['enfantA']);
  await l.delier();
  expect(l.etat()).toBe(null);
  expect(boite.cles()).toEqual([]);
});

test('une liaison abîmée ou d’un autre projet est ignorée', async () => {
  for (const brut of [
    'pas du json',
    'null',
    '{}',
    JSON.stringify({url: PROJET.url, famille: 'f', appareil: 'a', enfants: 'enfantA'}),
    JSON.stringify({url: 'https://autre.supabase.co', famille: 'f', appareil: 'a', enfants: ['enfantA']}),
  ]) {
    const boite = coffre();
    boite.setItem('mesVacances.liaison', brut);
    expect((await monter({boite})).l.etat(), brut).toBe(null);
  }
});

test('le suivi est ouvert en développement et sur l’application publiée, pas ailleurs', async () => {
  const {suiviOuvert} = await import('../../src/sync/supabase/projets.js');
  for (const hote of ['127.0.0.1', 'localhost', 'zahrati.app', 'abdomane.github.io'])
    expect(suiviOuvert(hote, 'production'), hote).toBe(true);
  for (const hote of ['', 'exemple.invalid', 'zahrati.app.exemple.invalid', 'github.io'])
    expect(suiviOuvert(hote, 'production'), hote).toBe(false);
  // la version d'essai l'ouvre à sa propre adresse, pas à celle des tablettes
  expect(suiviOuvert('dev.exemple.pages.dev', 'test')).toBe(true);
  expect(suiviOuvert('zahrati.app', 'test')).toBe(false);
});
