// Fonction du serveur « accepter-invitation » : un code et une adresse, un compte de parent et un e-mail.
// Le client d'administration Supabase est simulé ; les règles de la base ont leurs tests pgTAP.
import {expect, test} from '@playwright/test';
import {createHash} from 'node:crypto';
import {retourPour, traiter} from '../../supabase/functions/accepter-invitation/traiter.js';
import {PROJETS} from '../../src/sync/supabase/projets.js';

const ORIGINE = 'https://abdomane.github.io';
const RETOUR = 'https://abdomane.github.io/HolidaysApp/';
const CODE = 'ABCDEFGHJKMN2345';
const ADRESSE = 'parent@essai.invalid';

/* connu : ce que la base sait de l'adresse ; pannes : {étape: true}. */
function faux({invitation = {genre: 'rejoindre', id: 'i1'}, connu = null, pannes = {}} = {}) {
  const appels = [];
  const erreur = nom => ({data: null, error: {code: 'panne', message: `${nom} ${ADRESSE} ${CODE}`}});
  const donnees = {reserver_invitation: invitation, compte_de_l_adresse: connu};
  return {
    appels,
    noms: () => appels.map(a => a[0]),
    rpc: async (nom, args) => {
      appels.push([nom, args]);
      return pannes[nom] ? erreur(nom) : {data: donnees[nom] ?? null, error: null};
    },
    auth: {
      admin: {
        inviteUserByEmail: async (...args) => {
          appels.push(['invite', args]);
          return pannes.invite ? erreur('invite') : {data: {user: {id: connu?.id || 'neuf'}}, error: null};
        },
        deleteUser: async id => {
          appels.push(['deleteUser', id]);
          return {error: null};
        },
      },
    },
  };
}
async function demander(
  admin,
  corps = {code: CODE, email: ADRESSE},
  {methode = 'POST', origine = ORIGINE} = {},
) {
  const journal = [];
  const r = await traiter(
    new Request('https://serveur.invalid/functions/v1/accepter-invitation?retour=https://pirate.invalid', {
      method: methode,
      headers: {origin: origine},
      body: methode === 'POST' ? JSON.stringify(corps) : undefined,
    }),
    {admin: () => admin, origines: [ORIGINE], retour: RETOUR, journal: m => journal.push(m)},
  );
  return {
    statut: r.status,
    texte: await r.text(),
    permis: r.headers.get('access-control-allow-origin'),
    journal,
  };
}

test('un code et une adresse nouvelle : invitée, puis rattachée au code', async () => {
  const admin = faux();
  const r = await demander(admin, {
    code: 'abcd-efgh jkmn-2345',
    email: ' Parent@Essai.invalid ',
    retour: 'pirate',
  });
  expect([r.statut, r.texte]).toEqual([200, '{"envoye":true}']);
  expect(admin.appels).toEqual([
    ['reserver_invitation', {p_empreinte: createHash('sha256').update(CODE).digest('hex')}],
    ['compte_de_l_adresse', {p_email: ADRESSE}],
    ['invite', [ADRESSE, {redirectTo: RETOUR}]],
    ['rattacher_invite', {p_genre: 'rejoindre', p_id: 'i1', p_compte: 'neuf'}],
  ]);
});

test('une demande mal formée ou un code refusé : aucun e-mail', async () => {
  for (const corps of [
    null,
    {},
    {code: CODE},
    {code: 'ABCDEFGHJKMN', email: ADRESSE},
    {code: CODE, email: 'x@y'},
  ]) {
    const admin = faux();
    expect((await demander(admin, corps)).statut).toBe(400);
    expect(admin.appels).toEqual([]);
  }
  const admin = faux({invitation: null});
  const r = await demander(admin);
  expect([r.statut, r.texte, admin.noms()]).toEqual([403, '{"erreur":"code"}', ['reserver_invitation']]);
});

test('adresse connue ou non : la même réponse, et aucun compte existant n’est supprimé', async () => {
  const neuve = await demander(faux());
  for (const [connu, attendus] of [
    // dans une famille : le code est rendu
    [{id: 'c1', libre: false, confirme: true}, ['rendre_invitation']],
    // dans une famille, premier e-mail perdu : il repart
    [{id: 'c1', libre: false, confirme: false}, ['invite', 'rendre_invitation']],
    // sans famille : rattaché, sans nouvel e-mail
    [{id: 'c1', libre: true, confirme: true}, ['rattacher_invite']],
    [{id: 'c1', libre: true, confirme: false}, ['invite', 'rattacher_invite']],
  ]) {
    const admin = faux({connu});
    const r = await demander(admin);
    expect([r.statut, r.texte]).toEqual([neuve.statut, neuve.texte]);
    expect(admin.noms().slice(2)).toEqual(attendus);
  }
  const admin = faux({connu: {id: 'c1', libre: true, confirme: false}, pannes: {rattacher_invite: true}});
  expect((await demander(admin)).statut).toBe(500);
  expect(admin.noms()).not.toContain('deleteUser');
});

test('une panne rend le code, supprime le compte neuf et ne journalise ni code ni adresse', async () => {
  for (const [etape, attendus] of [
    ['compte_de_l_adresse', ['rendre_invitation']],
    ['invite', ['rendre_invitation']],
    ['rattacher_invite', ['deleteUser', 'rendre_invitation']],
  ]) {
    const admin = faux({pannes: {[etape]: true}});
    const r = await demander(admin);
    expect([r.statut, r.texte]).toEqual([500, '{"erreur":"serveur"}']);
    expect(admin.noms().slice(admin.noms().indexOf(etape) + 1)).toEqual(attendus);
    expect(r.journal).toHaveLength(1);
    expect(r.journal[0]).not.toMatch(/essai|ABCD/);
  }
});

test('méthodes, origines et adresse de retour', async () => {
  expect((await demander(faux(), null, {methode: 'GET'})).statut).toBe(405);
  expect(await demander(faux(), null, {methode: 'OPTIONS'})).toMatchObject({statut: 204, permis: ORIGINE});
  expect((await demander(faux(), undefined, {origine: 'https://pirate.invalid'})).permis).toBeNull();
  expect(retourPour(PROJETS.production.url)).toBe(RETOUR);
  expect(retourPour(PROJETS.test.url)).toBe('https://dev.holidaysapp-dev.pages.dev/');
});
