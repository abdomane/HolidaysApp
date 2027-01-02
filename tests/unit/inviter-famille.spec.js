// Fonction du serveur « inviter-famille » : l'administrateur, une adresse, un compte neuf avec sa famille, un e-mail.
// Les deux clients Supabase sont simulés ; les droits et les limites ont leurs tests pgTAP (inviter-famille.test.sql).
import {expect, test} from '@playwright/test';
import {traiter} from '../../supabase/functions/inviter-famille/traiter.js';

const ORIGINE = 'https://zahrati.app';
const RETOUR = 'https://zahrati.app/';
const ADRESSE = 'parent@essai.invalid';
const ID = '11111111-2222-3333-4444-555555555555';

/* refus : {étape: erreur}. reste : ce que la base sait de l'adresse après un envoi raté. */
function faux({refus = {}, reste = null} = {}) {
  const appels = [];
  const donnees = {
    preparer_famille_invitee: ID,
    preparer_renvoi_famille: ADRESSE,
    compte_de_l_adresse: reste,
  };
  const repondre = (qui, nom, args, data) => {
    appels.push([qui, nom, args]);
    const error = refus[nom];
    return error ? {data: null, error, status: error.status ?? 400} : {data, error: null, status: 200};
  };
  const rpc = qui => async (nom, args) => repondre(qui, nom, args, donnees[nom] ?? null);
  return {
    appels,
    noms: () => appels.map(([qui, nom]) => `${qui} ${nom}`),
    pour: session => ({rpc: rpc(session)}),
    admin: () => ({
      rpc: rpc('serveur'),
      auth: {
        admin: {
          inviteUserByEmail: async (...args) => repondre('serveur', 'invite', args, {user: {id: 'neuf'}}),
          deleteUser: async id => repondre('serveur', 'deleteUser', id, null),
        },
      },
    }),
  };
}
async function demander(
  base,
  corps = {email: ADRESSE},
  {methode = 'POST', origine = ORIGINE, session = 'Bearer s'} = {},
) {
  const journal = [];
  const r = await traiter(
    new Request('https://serveur.invalid/functions/v1/inviter-famille?retour=https://pirate.invalid', {
      method: methode,
      headers: {origin: origine, ...(session && {authorization: session})},
      body: methode === 'POST' ? JSON.stringify(corps) : undefined,
    }),
    {...base, origines: [ORIGINE], retour: RETOUR, journal: m => journal.push(m)},
  );
  const texte = await r.text();
  return {
    statut: r.status,
    texte,
    permis: r.headers.get('access-control-allow-origin'),
    entetes: r.headers,
    journal,
  };
}
const sql = (message, code = '23514', status = 400) => ({message, code, status});

test('une adresse neuve : préparée avec les droits de l’appelant, puis invitée et rattachée par le serveur', async () => {
  const base = faux();
  const r = await demander(base, {
    email: ' Parent@Essai.invalid ',
    retour: 'pirate',
    famille: 'f1',
    genre: 'rejoindre',
  });
  expect([r.statut, r.texte]).toEqual([200, '{"envoye":true}']);
  expect(base.appels).toEqual([
    ['Bearer s', 'preparer_famille_invitee', {p_email: ADRESSE}],
    ['serveur', 'invite', [ADRESSE, {redirectTo: RETOUR}]],
    ['serveur', 'rattacher_invite', {p_genre: 'nouvelle', p_id: ID, p_compte: 'neuf'}],
  ]);
});

test('renvoyer : l’adresse vient de la base, et rien n’est rattaché une deuxième fois', async () => {
  const base = faux();
  expect((await demander(base, {renvoyer: ID, email: 'pirate@essai.invalid'})).statut).toBe(200);
  expect(base.appels).toEqual([
    ['Bearer s', 'preparer_renvoi_famille', {p_id: ID}],
    ['serveur', 'invite', [ADRESSE, {redirectTo: RETOUR}]],
  ]);
});

test('un refus de la base : aucun e-mail, aucun compte, et le bon mot pour la page', async () => {
  for (const [erreur, statut, mot] of [
    [sql('réservé à l’administrateur', '42501', 403), 403, 'droit'], // sans code vérifié, ou pas administrateur
    [sql('JWT expired', 'PGRST303', 401), 401, 'session'],
    [sql('introuvable', 'PGRST202', 404), 404, 'absente'],
    [sql('adresse connue'), 409, 'connue'],
    [sql('déjà invitée'), 409, 'dejaInvitee'],
    [sql('envoi en cours'), 409, 'enCours'],
    [sql('plus de place'), 409, 'place'],
    [sql("trop d'envois"), 429, 'jour'],
    [sql('adresse refusée', '22023'), 400, 'adresse'],
  ]) {
    const base = faux({refus: {preparer_famille_invitee: erreur}});
    const r = await demander(base);
    expect([r.statut, r.texte, r.journal]).toEqual([statut, `{"erreur":"${mot}"}`, []]);
    expect(base.noms()).toEqual(['Bearer s preparer_famille_invitee']);
  }
  for (const [message, statut, mot] of [
    ['invitation introuvable', 409, 'introuvable'],
    ['déjà acceptée', 409, 'acceptee'],
    ['trop de renvois', 409, 'renvois'],
    ['trop tôt', 429, 'tot'],
  ]) {
    const base = faux({refus: {preparer_renvoi_famille: sql(message)}});
    const r = await demander(base, {renvoyer: ID});
    expect([r.statut, r.texte]).toEqual([statut, `{"erreur":"${mot}"}`]);
    expect(base.noms()).toEqual(['Bearer s preparer_renvoi_famille']);
  }
});

test('un envoi raté ne laisse rien, et ne supprime jamais un compte utilisé', async () => {
  const limite = {invite: {code: 'over_email_send_rate_limit', message: `limite ${ADRESSE}`, status: 429}};
  const panne = {rattacher_invite: {code: 'panne', message: `panne ${ADRESSE}`}};
  const abandonne = {id: 'neuf', libre: true, confirme: false};
  for (const [refus, reste, statut, supprime] of [
    [limite, null, 429, false],
    [limite, abandonne, 429, true],
    [panne, abandonne, 500, true],
    [panne, {...abandonne, libre: false}, 500, false],
    [panne, {...abandonne, confirme: true}, 500, false],
  ]) {
    const base = faux({refus, reste});
    const r = await demander(base);
    expect(r.statut).toBe(statut);
    expect(base.noms().includes('serveur deleteUser')).toBe(supprime);
    expect(base.appels.at(-1)).toEqual(['Bearer s', 'annuler_famille_invitee', {p_id: ID}]);
    expect(r.texte + r.journal).not.toContain('essai');
  }
  // confirmé entre la préparation et l'envoi : le service des comptes refuse
  const base = faux({refus: {invite: {code: 'email_exists', message: 'x', status: 422}}});
  expect((await demander(base)).texte).toBe('{"erreur":"connue"}');
  const r = await demander(faux({refus: {invite: {message: ADRESSE, status: 500}}}), {renvoyer: ID});
  expect([r.statut, r.journal]).toEqual([500, ['envoi : erreur']]);
});

test('sans session ou mal formée : la base n’est même pas appelée', async () => {
  for (const [corps, plus, statut] of [
    [undefined, {session: ''}, 401],
    [undefined, {session: 'Basic abc'}, 401],
    [null, {}, 400],
    [{}, {}, 400],
    [{email: 'x@y'}, {}, 400],
    [{email: `${'x'.repeat(250)}@essai.invalid`}, {}, 400],
    [{renvoyer: 'x'}, {}, 400],
    [undefined, {methode: 'GET'}, 405],
  ]) {
    const base = faux();
    expect((await demander(base, corps, plus)).statut).toBe(statut);
    expect(base.appels).toEqual([]);
  }
});

test('origines : la page de l’application seulement, avec sa session', async () => {
  const r = await demander(faux(), null, {methode: 'OPTIONS', session: ''});
  expect([r.statut, r.permis]).toEqual([204, ORIGINE]);
  expect(r.entetes.get('access-control-allow-headers')).toContain('authorization');
  expect((await demander(faux(), undefined, {origine: 'https://pirate.invalid'})).permis).toBeNull();
});
