// Le compte du parent : ce qu'il lit d'une copie, ce qu'il retélécharge, et ce qu'il dit quand ça échoue.
import {fauxReglages} from '../support/faux-reglages.js';
import {expect, test} from '@playwright/test';
import {afficher, planDuJour} from '../../src/core/plans.js';
import {resume} from '../../src/core/suivi-parent.js';
import {VERSION_ACCORD} from '../../src/data/accord.js';
import {jour, malus} from '../fixtures/jeux.js';
import {CODE, ENVOI, PARENT, accord, enfants, ligne} from '../support/serveur-parent.js';

const PROJET = {url: 'https://essai.supabase.co', cle: 'sb_publishable_essai'};
const [A, B] = ['GIDTEST000k1', 'GIDTEST000k2'];
const json = (status, corps) => new Response(JSON.stringify(corps), {status});
const JETONS = {access_token: 'acces', refresh_token: 'suite', expires_in: 3600};

/* Un compte dont le serveur est simulé ; `etat` se change pendant le test. */
async function monter(etat = {}) {
  const {compteParent} = await import('../../src/sync/supabase/compte-parent.js');
  const donnees = new Map();
  const coffre = {
    getItem: k => donnees.get(k) ?? null,
    setItem: (k, v) => donnees.set(k, String(v)),
    removeItem: k => donnees.delete(k),
  };
  const demandes = [];
  const demander = async (url, options) => {
    const {pathname, searchParams} = new URL(url);
    const table = pathname.split('/').pop();
    demandes.push(`${table}?${searchParams.get('select') || ''}`);
    if (etat.coupe) throw new TypeError('réseau');
    if (table === 'token') return json(etat.jetons || 200, etat.jetons ? {} : JETONS);
    if (table === 'logout') return json(200, {});
    if (etat.panne) return json(etat.panne, {});
    if (table === 'parents') return json(200, etat.parents || [{famille_id: 'f1'}]);
    if (table === 'user') return json(200, {email: PARENT.email});
    if (table === 'mes_parents') return json(etat.moi ? 200 : 404, etat.moi || {});
    if (['retirer_parent', 'supprimer_mon_compte'].includes(table)) {
      etat.recu = [table, JSON.parse(options.body)];
      if (etat.coupeApres) throw new TypeError('réseau');
      return etat.refus ? json(etat.refus, {message: etat.message}) : new Response(null, {status: 204});
    }
    if (table === 'familles') return json(200, etat.retire ? [] : [etat.accord || accord()]);
    if (['donner_accord', 'demander_retrait', 'effacer_enfant'].includes(table)) {
      const corps = JSON.parse(options.body);
      if (etat.sansMigration20 && 'p_voulu' in corps) return json(404, {code: 'PGRST202'});
      etat.recu = [table, corps];
      return new Response(null, {status: 204});
    }
    const relies = (etat.relies || [A, B]).map(g => ({appareil_id: 'ap1', enfant_gid: g}));
    if (table === 'appareil_enfants') return json(200, relies);
    if (table === 'mes_defis') return json(etat.dfs ? 200 : 404, etat.dfs || {});
    if (table === 'mes_groupes') return json(etat.gf ? 200 : 404, etat.gf || {});
    if (table === 'repondre_grande_famille') return json(etat.refus || 200, {message: etat.message});
    if (table === 'creer_code') return json(200, etat.code ?? CODE);
    if (table === 'demandes') {
      if (options.method === 'GET') return json(200, etat.demandes || []);
      etat.recu = [options.method, searchParams.get('id'), JSON.parse(options.body)];
      return etat.refus ? json(etat.refus, {}) : json(200, etat.inconnue ? [] : [{id: 'd1'}]);
    }
    if (table === 'reglages') {
      etat.reglages ||= fauxReglages('parent');
      const r = etat.reglages.repondre(options.method, url, options.body && JSON.parse(options.body));
      return r.donnees === null ? new Response(null, {status: r.statut}) : json(r.statut, r.donnees);
    }
    if (table === 'appareils' && options.method === 'PATCH') {
      etat.retrait = searchParams.get('id');
      return json(200, etat.inconnue ? [] : [{id: 'ap1'}]);
    }
    if (table === 'appareils') return json(200, [{id: 'ap1', relie_le: ENVOI, vu_le: null}]);
    const voulus = searchParams.get('enfant_gid');
    const copies = (etat.copies || []).filter(c => !voulus || voulus.includes(c.enfant_gid));
    return json(200, copies);
  };
  const compte = compteParent(PROJET, {demander, coffre: () => coffre});
  return {compte, demandes, donnees, etat};
}
const entrer = m => m.compte.connecter(PARENT.email, PARENT.motDePasse);

test('la connexion retient que l’appareil est celui d’un parent, jamais le mot de passe', async () => {
  const m = await monter();
  expect(m.compte.actif()).toBe(false);
  expect(await entrer(m)).toEqual({ok: true});
  expect(m.compte.actif()).toBe(true);
  expect(JSON.stringify([...m.donnees])).not.toContain(PARENT.motDePasse);
  await m.compte.deconnecter();
  expect(m.compte.actif()).toBe(false);
  expect(m.donnees.size).toBe(0);
});

for (const [cas, etat, raison] of [
  ['mauvais mot de passe', {jetons: 400}, 'identifiants'],
  ['trop d’essais', {jetons: 429}, 'limite'],
  ['service en panne', {jetons: 500}, 'serveur'],
  ['pas de connexion', {coupe: true}, 'reseau'],
  ['compte sans famille, comme celui d’une tablette', {parents: []}, 'famille'],
])
  test(`connexion refusée : ${cas}`, async () => {
    const m = await monter(etat);
    expect(await entrer(m)).toEqual({ok: false, raison});
    expect(m.compte.actif()).toBe(false);
    expect(m.compte.connecte()).toBe(false);
  });

test('une copie déjà lue n’est pas retéléchargée tant que sa date ne change pas', async () => {
  const copies = enfants().map(k => ligne(k));
  const m = await monter({copies});
  await entrer(m);
  const lu = await m.compte.lire();
  expect(lu.enfants.map(e => [e.gid, e.kid.s.name, e.relie])).toEqual([
    [A, 'Enfant A', true],
    [B, 'Enfant B', true],
  ]);
  const contenus = () => m.demandes.filter(d => d.startsWith('copies') && d.includes('contenu')).length;
  expect(contenus()).toBe(1);
  await m.compte.lire();
  expect(contenus()).toBe(1);
  copies[1].maj_le = '2026-12-24T10:45:00+00:00';
  expect((await m.compte.lire()).enfants[1].le).toBe(copies[1].maj_le);
  expect(contenus()).toBe(2);
});

test('une tablette retirée et un premier envoi attendu se distinguent', async () => {
  const m = await monter({copies: [ligne(enfants()[0])], relies: [B]});
  await entrer(m);
  const lu = await m.compte.lire();
  expect(lu.enfants.map(e => [e.gid, e.relie])).toEqual([[A, false]]);
  expect(lu.sansCopie).toBe(1);
});

test('une lecture qui échoue dit pourquoi', async () => {
  const m = await monter({copies: []});
  await entrer(m);
  m.etat.panne = 500;
  expect(await m.compte.lire()).toEqual({ok: false, raison: 'serveur'});
  m.etat.coupe = true;
  expect(await m.compte.lire()).toEqual({ok: false, raison: 'reseau'});
});

test('un code de liaison, ou la raison de l’échec', async () => {
  const m = await monter();
  await entrer(m);
  expect(await m.compte.creerCode()).toEqual({ok: true, code: CODE});
  m.etat.code = {inattendu: 1};
  expect(await m.compte.creerCode()).toEqual({ok: false, raison: 'serveur'});
  m.etat.coupe = true;
  expect(await m.compte.creerCode()).toEqual({ok: false, raison: 'reseau'});
});

for (const [cas, ligneFamille, attendu] of [
  ['jamais donné', {consentement_version: null, consentement_le: null}, 'absent'],
  ['donné pour un ancien texte', {consentement_version: 'essai'}, 'nouveau'],
  ['donné avant la reprise sur une nouvelle tablette', {consentement_version: '2027-01-d'}, 'nouveau'],
  ['retiré', {retrait_demande_le: ENVOI}, 'retrait'],
])
  test(`accord ${cas} : aucune donnée d’enfant n’est téléchargée`, async () => {
    const m = await monter({copies: enfants().map(k => ligne(k)), accord: accord(ligneFamille)});
    await entrer(m);
    const r = await m.compte.lire();
    expect(r).toMatchObject({ok: true, accord: attendu, enfants: [], tablettes: [], sansCopie: 0});
    expect(m.demandes.filter(d => d.includes('contenu'))).toEqual([]);
  });

test('donner son accord envoie la version du texte ; le retrait dit qu’il est voulu', async () => {
  const m = await monter();
  await entrer(m);
  expect(await m.compte.lire()).toMatchObject({accord: 'donne', accordLe: ENVOI});
  expect(await m.compte.donnerAccord()).toEqual({ok: true});
  expect(m.etat.recu).toEqual(['donner_accord', {p_version: VERSION_ACCORD}]);
  expect(VERSION_ACCORD.length).toBeLessThanOrEqual(20); // la limite de la base
  expect(await m.compte.demanderRetrait()).toEqual({ok: true});
  expect(m.etat.recu).toEqual(['demander_retrait', {p_voulu: true}]);
  m.etat.sansMigration20 = true;
  expect(await m.compte.demanderRetrait()).toEqual({ok: true});
  expect(m.etat.recu).toEqual(['demander_retrait', {}]);
  m.etat.coupe = true;
  expect(await m.compte.donnerAccord()).toEqual({ok: false, raison: 'reseau'});
  expect(await m.compte.demanderRetrait()).toEqual({ok: false, raison: 'reseau'});
});

test('un accord plus récent que cette version de l’application : rien à redemander, les enfants sont là', async () => {
  const m = await monter({
    copies: enfants().map(k => ligne(k)),
    accord: accord({consentement_version: '2099-01-a'}),
  });
  await entrer(m);
  const r = await m.compte.lire();
  expect(r).toMatchObject({ok: true, accord: 'donne'});
  expect(r.enfants).toHaveLength(2);
});

test('effacer un enfant en ligne, et un échec n’est pas annoncé comme fait', async () => {
  const m = await monter();
  await entrer(m);
  expect(await m.compte.effacerEnfant(A)).toEqual({ok: true});
  expect(m.etat.recu).toEqual(['effacer_enfant', {p_gid: A}]);
  m.etat.panne = 404; // la base n'a pas encore cette opération
  expect(await m.compte.effacerEnfant(A)).toEqual({ok: false, raison: 'serveur'});
  m.etat.coupe = true;
  expect(await m.compte.effacerEnfant(A)).toEqual({ok: false, raison: 'reseau'});
});

test('groupes et défis : absents si la base ne la connaît pas, et les refus ont leur raison', async () => {
  const m = await monter();
  await entrer(m);
  expect((await m.compte.lire()).gf).toBeNull();
  expect((await m.compte.lire()).dfs).toBeNull();
  m.etat.gf = {enfants: [], groupes: []};
  const d = {ty: 'c', d1: '2026-12-19', d2: '2026-12-28', k: [A, B], u: 1};
  m.etat.dfs = {
    enfants: {[A]: {p: {n: 'Enfant A', g: 'f', th: 'rasp'}, j: {}, fa: true, gr: ['g1']}, B: null},
    defis: {defitest01: {...d, gr: 'g1'}, defitest02: {...d, gr: null}, x: 3},
  };
  const {dfs} = await m.compte.lire();
  expect(Object.keys(dfs.enfants)).toEqual([A]);
  expect(dfs.enfants[A].gr).toEqual(['g1']);
  expect(Object.values(dfs.defis).map(x => x.gr)).toEqual(['g1', '']);
  expect((await m.compte.lire()).gf).toEqual(m.etat.gf);
  Object.assign(m.etat, {refus: 400, message: 'grande famille pleine'});
  const accepter = () => m.compte.grandeFamille('repondre_grande_famille', {p_famille: 'f2', p_oui: true});
  expect(await accepter()).toEqual({ok: false, raison: 'groupePlein'});
  m.etat.message = 'autre';
  expect(await accepter()).toEqual({ok: false, raison: 'serveur'});
});

test('supprimer son compte : le mot de passe d’abord, et chaque échec a sa raison', async () => {
  const m = await monter();
  await entrer(m);
  m.etat.jetons = 400;
  expect(await m.compte.supprimer('faux')).toEqual({ok: false, raison: 'actuel'});
  expect(m.etat.recu).toBeUndefined(); // rien n'est demandé à la base
  expect(m.compte.connecte()).toBe(true);
  m.etat.jetons = 0;
  Object.assign(m.etat, {refus: 400, message: 'administrateur'});
  expect(await m.compte.supprimer(PARENT.motDePasse)).toEqual({ok: false, raison: 'administrateur'});
  m.etat.coupeApres = true;
  expect(await m.compte.supprimer(PARENT.motDePasse)).toEqual({ok: false, raison: 'coupure'});
  Object.assign(m.etat, {coupeApres: false, refus: 0});
  expect(await m.compte.supprimer(PARENT.motDePasse)).toEqual({ok: true});
  expect(m.etat.recu).toEqual(['supprimer_mon_compte', {}]);
  expect(m.donnees.size).toBe(0); // plus rien sur le téléphone
});

test('retirer un parent ; et un parent retiré est déconnecté à la lecture suivante', async () => {
  const m = await monter({moi: {proprietaire: true, administrateur: false, autres: 1, parents: []}});
  await entrer(m);
  expect((await m.compte.lire()).moi).toEqual(m.etat.moi);
  expect(await m.compte.retirerParent('p2')).toEqual({ok: true});
  expect(m.etat.recu).toEqual(['retirer_parent', {p_compte: 'p2'}]);
  Object.assign(m.etat, {refus: 400, message: 'parent introuvable'});
  expect(await m.compte.retirerParent('p2')).toEqual({ok: false, raison: 'parentParti'});
  m.etat.retire = true;
  expect(await m.compte.lire()).toEqual({ok: false, raison: 'sansFamille'});
  expect(m.compte.connecte()).toBe(false);
  expect(m.compte.actif()).toBe(false);
});

test('les tablettes avec leurs enfants, et le retrait d’une seule', async () => {
  const m = await monter({copies: []});
  await entrer(m);
  const {tablettes} = await m.compte.lire();
  expect(tablettes).toEqual([{id: 'ap1', le: ENVOI, vu: null, enfants: [A, B]}]);
  expect(await m.compte.retirer('ap1')).toEqual({ok: true});
  expect(m.etat.retrait).toBe('eq.ap1');
  // le serveur accepte mais n'a rien changé : ce n'est pas un succès
  m.etat.inconnue = true;
  expect(await m.compte.retirer('ap1')).toEqual({ok: false, raison: 'serveur'});
});

test('une copie illisible, étrangère ou trop récente ne fait rien planter', async () => {
  const {lireCopie} = await import('../../src/sync/supabase/compte-parent.js');
  const bonne = ligne(enfants()[0]);
  expect(lireCopie(bonne)).toMatchObject({gid: A, le: ENVOI, kid: {s: {name: 'Enfant A'}}, malus: {}});
  expect(lireCopie({...bonne, version_format: 99}).erreur).toBe('version');
  // une tablette pas encore rechargée n'annonce pas ce qu'elle sait appliquer
  expect(lireCopie(bonne).reponses).toContain('recompense');
  for (const reponses of [undefined, null, 'recompense'])
    expect(lireCopie({...bonne, contenu: {...bonne.contenu, reponses}}).reponses).toEqual([
      'habitude',
      'action',
      'conversion',
    ]);
  for (const contenu of [null, 'x', {}, {enfant: null}, {enfant: 3}, {enfant: []}])
    expect(lireCopie({...bonne, contenu}).erreur).toBe('illisible');
  expect(lireCopie({...bonne, enfant_gid: B}).erreur).toBe('illisible');
});

test('le résumé reprend les règles de la tablette, et range ce qui attend une réponse', async () => {
  const {lireCopie} = await import('../../src/sync/supabase/compte-parent.js');
  const {kid} = lireCopie(ligne(enfants()[0]));
  const T = jour(24);
  afficher(kid, planDuJour(kid, T));
  const sans = resume(kid, {}, T);
  expect(sans.attentes.map(a => [a.type, a.cible])).toEqual([
    ['habitude', 'habit1'],
    ['action', 'action1'],
    ['conversion', 'conv1'],
    ['recompense', 'recomp1'],
  ]);
  expect(sans.missions.filter(m => !m.fait).map(m => m.id)).toEqual(['l']);
  expect(sans.habitudes.map(h => h.etat || '')).toEqual(['attente', 'validee', '']);
  expect(sans.plan).toMatchObject({rang: 6, jours: 16});
  // un malus au-delà des étoiles disponibles devient une dette, comme sur la tablette
  const avec = resume(kid, {mal0000001: malus('mal0000001', 50)}, T);
  expect(avec.etoiles.avail).toBe(0);
  expect(avec.etoiles.dette).toBeGreaterThan(0);
});

/* Changer de mot de passe : `etat.refus` = {étape: [statut, error_code]} ; `coupeA` : étape où le réseau tombe. */
async function monterMotDePasse(etat = {}) {
  const {compteParent} = await import('../../src/sync/supabase/compte-parent.js');
  const donnees = new Map();
  const coffre = {
    getItem: k => donnees.get(k) ?? null,
    setItem: (k, v) => donnees.set(k, String(v)),
    removeItem: k => donnees.delete(k),
  };
  const demandes = [];
  let n = 0;
  const demander = async (url, {method, headers, body}) => {
    const {pathname} = new URL(url);
    const quoi = `${method} ${pathname.split('/').pop()}`;
    demandes.push({quoi, jeton: headers.Authorization?.slice(7), corps: body && JSON.parse(body)});
    if (quoi === 'GET parents') return json(200, [{famille_id: 'f1'}]);
    if (n && etat.coupeA === quoi) throw new TypeError('réseau');
    if (n && etat.refus?.[quoi]) return json(etat.refus[quoi][0], {error_code: etat.refus[quoi][1]});
    if (quoi === 'POST token')
      return json(200, {...JETONS, access_token: `acces${++n}`, refresh_token: `suite${n}`});
    if (quoi === 'GET user') return json(200, {email: PARENT.email});
    return json(200, {});
  };
  const compte = compteParent(PROJET, {demander, coffre: () => coffre});
  await compte.connecter(PARENT.email, PARENT.motDePasse);
  demandes.length = 0;
  const jeton = () => JSON.parse(donnees.get('mesVacances.supabase') || 'null')?.acces;
  return {compte, demandes, donnees, jeton};
}
const NOUVEAU = 'un nouveau mot de passe';

test('changer de mot de passe : l’ancien est vérifié, puis le nouveau part avec la session neuve', async () => {
  const m = await monterMotDePasse();
  expect(await m.compte.changerMotDePasse(PARENT.motDePasse, NOUVEAU)).toEqual({ok: true});
  expect(m.demandes).toEqual([
    {quoi: 'GET user', jeton: 'acces1', corps: undefined},
    {quoi: 'POST token', jeton: undefined, corps: {email: PARENT.email, password: PARENT.motDePasse}},
    {quoi: 'PUT user', jeton: 'acces2', corps: {password: NOUVEAU, current_password: PARENT.motDePasse}},
  ]);
  expect(m.jeton()).toBe('acces2');
  expect(JSON.stringify([...m.donnees])).not.toMatch(/mot de passe/);
});

test('ancien mot de passe faux : rien n’est changé, et le parent reste connecté', async () => {
  const m = await monterMotDePasse({refus: {'POST token': [400, 'invalid_credentials']}});
  expect(await m.compte.changerMotDePasse('faux', NOUVEAU)).toEqual({ok: false, raison: 'actuel'});
  expect(m.demandes.map(d => d.quoi)).toEqual(['GET user', 'POST token']);
  expect(m.jeton()).toBe('acces1');
});

for (const [nom, etat, raison] of [
  ['trop d’essais', {refus: {'POST token': [429, 'over_request_rate_limit']}}, 'limite'],
  ['trop faible', {refus: {'PUT user': [422, 'weak_password']}}, 'faible'],
  ['identique', {refus: {'PUT user': [422, 'same_password']}}, 'meme'],
  ['panne', {refus: {'PUT user': [500, '']}}, 'serveur'],
  ['réseau coupé avant', {coupeA: 'POST token'}, 'reseau'],
  // la réponse s'est perdue : le changement a peut-être été enregistré
  ['réseau coupé pendant', {coupeA: 'PUT user'}, 'incertain'],
])
  test(`changement refusé (${nom}) : la raison est dite, et le parent reste connecté`, async () => {
    const m = await monterMotDePasse(etat);
    expect(await m.compte.changerMotDePasse(PARENT.motDePasse, NOUVEAU)).toEqual({ok: false, raison});
    expect(m.compte.connecte()).toBe(true);
  });

test('changement refusé : la session d’avant est fermée, une seule reste ouverte', async () => {
  const m = await monterMotDePasse({refus: {'PUT user': [422, 'same_password']}});
  await m.compte.changerMotDePasse(PARENT.motDePasse, NOUVEAU);
  expect(m.demandes.at(-1)).toMatchObject({quoi: 'POST logout', jeton: 'acces1'});
  expect(m.jeton()).toBe('acces2');
});

test('sans session, aucun changement ne part', async () => {
  const m = await monterMotDePasse();
  await m.compte.deconnecter();
  m.demandes.length = 0;
  expect(await m.compte.changerMotDePasse('a', NOUVEAU)).toEqual({ok: false, raison: 'session'});
  expect(m.demandes).toEqual([]);
});

test('répondre à des habitudes : une demande par ligne, pour la famille du compte', async () => {
  const m = await monter({demandes: [{id: 'd0', enfant_gid: B}]});
  await entrer(m);
  expect((await m.compte.lire()).demandes).toEqual([{id: 'd0', enfant_gid: B}]);
  const r = await m.compte.repondre({gid: A, type: 'habitude', decision: 'accepter', cibles: ['h1', 'h2']});
  const [methode, , lignes] = m.etat.recu;
  expect(methode).toBe('POST');
  expect(r).toEqual({ok: true, demandes: lignes});
  expect(lignes.map(l => ({...l, id: ''}))).toEqual(
    ['h1', 'h2'].map(cible => ({
      id: '',
      famille_id: 'f1',
      enfant_gid: A,
      type: 'habitude',
      decision: 'accepter',
      cible_id: cible,
    })),
  );
  expect(new Set(lignes.map(l => l.id)).size).toBe(2);
  expect(lignes[0].id).toMatch(/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/);
});

test('accepter une bonne action envoie les pièces choisies ; la refuser n’en envoie pas', async () => {
  const m = await monter();
  await entrer(m);
  await m.compte.lire();
  await m.compte.repondre({gid: A, type: 'action', decision: 'accepter', cibles: ['a1'], pieces: 5});
  expect(m.etat.recu[2]).toMatchObject([{type: 'action', decision: 'accepter', cible_id: 'a1', pieces: 5}]);
  await m.compte.repondre({gid: A, type: 'action', decision: 'refuser', cibles: ['a1']});
  expect(m.etat.recu[2][0]).not.toHaveProperty('pieces');
});

test('répondre ou annuler trop tard : la raison le dit', async () => {
  const m = await monter({refus: 409});
  await entrer(m);
  await m.compte.lire();
  expect(await m.compte.repondre({gid: A, type: 'habitude', decision: 'refuser', cibles: ['h1']})).toEqual({
    ok: false,
    raison: 'deja',
  });
  m.etat.refus = 400;
  expect(await m.compte.annuler('d1')).toEqual({ok: false, raison: 'traitee'});
  m.etat.refus = 500;
  expect(await m.compte.repondre({gid: A, type: 'habitude', decision: 'refuser', cibles: ['h1']})).toEqual({
    ok: false,
    raison: 'serveur',
  });
  expect(await m.compte.annuler('d1')).toEqual({ok: false, raison: 'serveur'});
  m.etat.refus = 0;
  expect(await m.compte.annuler('d1')).toEqual({ok: true});
  expect(m.etat.recu).toEqual(['PATCH', 'eq.d1', {statut: 'annulee'}]);
  m.etat.inconnue = true;
  expect(await m.compte.annuler('d1')).toEqual({ok: false, raison: 'traitee'});
});

/* ——— Les listes modifiables ——— */

const GLACE = {gid: A, genre: 'recompense', id: 'glace1', contenu: {t: 'Glace', c: 9, o: 0}, actif: true};

test('un élément s’ajoute, se modifie et se retire ; la lecture suivante le montre', async () => {
  const m = await monter();
  await entrer(m);
  expect((await m.compte.lire()).reglages).toEqual([]);
  expect(await m.compte.ecrireReglage({...GLACE, version: 0})).toEqual({ok: true});
  const [l] = (await m.compte.lire()).reglages;
  expect(l).toMatchObject({local_id: 'glace1', version: 1, actif: true, modifie_depuis: 'parent'});
  const plusCher = {...GLACE, contenu: {...GLACE.contenu, c: 12}};
  expect(await m.compte.ecrireReglage({...plusCher, version: 1})).toEqual({ok: true});
  expect(await m.compte.ecrireReglage({...plusCher, version: 2, actif: false})).toEqual({ok: true});
  expect((await m.compte.lire()).reglages).toMatchObject([{version: 3, actif: false, contenu: {c: 12}}]);
});

test('une version dépassée n’écrit rien, et chaque refus a sa raison', async () => {
  const m = await monter();
  await entrer(m);
  await m.compte.lire();
  await m.compte.ecrireReglage({...GLACE, version: 0});
  await m.compte.ecrireReglage({...GLACE, version: 1});
  const change = {ok: false, raison: 'change'};
  expect(await m.compte.ecrireReglage({...GLACE, contenu: {t: 'Perdu', c: 1}, version: 1})).toEqual(change);
  expect(await m.compte.ecrireReglage({...GLACE, version: 0})).toEqual(change); // déjà créé
  expect(m.etat.reglages.lignes[0].contenu.t).toBe('Glace');
  for (let i = 0; i < 8; i++)
    await m.compte.ecrireReglage({...GLACE, genre: 'habitude', id: `hab${i}x`, version: 0});
  const neuvieme = {...GLACE, genre: 'habitude', id: 'hab9x', version: 0};
  expect(await m.compte.ecrireReglage(neuvieme)).toEqual({ok: false, raison: 'pleine'});
  m.etat.reglages.panne = 500;
  expect(await m.compte.ecrireReglage(neuvieme)).toEqual({ok: false, raison: 'serveur'});
  m.etat.coupe = true;
  expect(await m.compte.ecrireReglage(neuvieme)).toEqual({ok: false, raison: 'reseau'});
});

test('une base sans la table des listes n’empêche pas la lecture', async () => {
  const m = await monter({reglages: Object.assign(fauxReglages('parent'), {panne: 404})});
  await entrer(m);
  expect(await m.compte.lire()).toMatchObject({ok: true, reglages: null});
  m.etat.reglages.panne = 500; // une vraie panne, elle, se dit
  expect(await m.compte.lire()).toEqual({ok: false, raison: 'serveur'});
});
