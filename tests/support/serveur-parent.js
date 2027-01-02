// Faux Supabase pour le téléphone d'un parent : connexion, puis lecture des copies de ses enfants.
import {copieEnfant} from '../../src/core/copie.js';
import {VERSION_ACCORD} from '../../src/data/accord.js';
import {fauxReglages} from './faux-reglages.js';
import {INSTANT, enfant, jour, journee} from '../fixtures/jeux.js';

const SERVEUR = 'https://blsocgfhkxlgkjtrpirz.supabase.co/**';
const ENTETES = {'access-control-allow-origin': '*', 'access-control-allow-headers': '*'};
export const PARENT = {email: 'parent@essai.invalid', motDePasse: 'mot de passe d’essai'};
export const CODE = 'ABCDEFGH2345';
export const ENVOI = '2026-12-24T10:30:00+00:00';

/* La ligne de `familles` : accord donné par défaut. */
export const accord = (plus = {}) => ({
  id: 'f1',
  consentement_version: VERSION_ACCORD,
  consentement_le: ENVOI,
  retrait_demande_le: null,
  ...plus,
});

const HABITUDES = [
  {id: 'ha1', k: 'lit', t: 'Faire mon lit', c: 1, i: '🛏️'},
  {id: 'ha2', k: '', t: 'Ranger le cartable', a: 'ترتيب الحقيبة', c: 2, i: '🎒'},
  {id: 'ha3', k: '', t: 'Boire de l’eau', a: 'شرب الماء', c: 1, i: '💧'},
];
const deHabitude = (id, h, plus) => ({
  id,
  t: h.t,
  a: h.a,
  k: h.k,
  at: INSTANT,
  h: h.id,
  jr: jour(24),
  ...plus,
});

/* Deux enfants : l'un avec une demande de chaque type, l'autre à jour. */
export const enfants = (noms = ['Enfant A', 'Enfant B']) => [
  enfant('k1', noms[0], {
    reglages: {
      pid: 'planessai1',
      t: 'Vacances de Noël',
      ta: 'عطلة الشتاء',
      tasks: ['h', 'j', 'l', 'csport'],
      cust: {csport: {t: 'Sport', ic: 'ball', col: 'rose', note: false, k: ''}},
    },
    jours: {[jour(23)]: journee(), [jour(24)]: {...journee({histoires: 0}), x: {csport: {k: true}}}},
    bonus: 4,
    rw: {
      list: [],
      req: [{id: 'recomp1', t: 'Choisir le film', a: 'اختيار الفيلم', c: 6, at: INSTANT}],
      got: [],
    },
    ba: {
      list: [],
      req: [
        {id: 'action1', t: 'Aider à table', a: 'المساعدة في المائدة', k: '', c: 3, note: '', at: INSTANT},
        deHabitude('habit1', HABITUDES[0], {c: 1}),
      ],
      got: [
        deHabitude('habit2', HABITUDES[1], {n: 2}),
        {id: 'action0', t: 'Ranger', k: '', n: 10, at: INSTANT},
      ],
      conv: [],
      creq: [{id: 'conv1', p: 8, at: INSTANT}],
    },
    ha: {list: HABITUDES},
  }),
  enfant('k2', noms[1], {reglages: {theme: 'ocean', g: 'm', end: jour(30)}, ha: {list: []}}),
];

export const ligne = (kid, plus = {}) => ({
  ...copieEnfant(kid, {fam: {malus: {}, defis: {}}, mty: []}),
  maj_le: ENVOI,
  ...plus,
});

/* etat : {copies, relies, tablettes, demandes, accord, jetons, parents, refusMdp, refusLien, refusVerif, panne,
   reglages}, modifiable pendant le test. Renvoie les demandes
   reçues. Sans `tablettes`, une seule tablette porte tous les enfants reliés. */
export async function serveurParent(page, etat) {
  const recues = [];
  await page.route(SERVEUR, route => {
    const q = route.request();
    if (q.method() === 'OPTIONS') return route.fulfill({status: 204, headers: ENTETES});
    const {pathname, searchParams} = new URL(q.url());
    const table = pathname.split('/').pop();
    const jeton = (q.headers().authorization || '').replace('Bearer ', '');
    recues.push({methode: q.method(), table, champs: searchParams.get('select') || '', jeton});
    const repondre = (status, json) => route.fulfill({status, headers: ENTETES, json});
    if (table === 'user') {
      if (etat.refusLien) return etat.refusLien === 'reseau' ? route.abort() : repondre(etat.refusLien, {});
      if (q.method() === 'GET') return repondre(200, {email: PARENT.email});
      etat.nouveau = q.postDataJSON().password;
      const refus = etat.refusMdp;
      return refus ? repondre(422, {error_code: refus}) : repondre(200, {email: PARENT.email});
    }
    if (table === 'verify') {
      (etat.verifies ||= []).push(q.postDataJSON());
      if (etat.refusVerif)
        return etat.refusVerif === 'reseau' ? route.abort() : repondre(etat.refusVerif, {});
      return repondre(200, {access_token: 'jetonlien', refresh_token: 'suitelien', expires_in: 3600});
    }
    if (table === 'token') {
      const statut = etat.jetons || 200;
      const jetons = {access_token: 'acces', refresh_token: 'suite', expires_in: 3600};
      return repondre(statut, statut === 200 ? jetons : {});
    }
    if (table === 'logout') return route.fulfill({status: 204, headers: ENTETES});
    if (etat.panne) return etat.panne === 'reseau' ? route.abort() : repondre(etat.panne, {});
    if (table === 'parents') return repondre(200, etat.parents || [{famille_id: 'f1'}]);
    etat.accord ||= accord();
    if (table === 'familles') return repondre(200, etat.retire ? [] : [etat.accord]);
    if (table === 'donner_accord') {
      etat.accord = accord({consentement_version: q.postDataJSON().p_version});
      return route.fulfill({status: 204, headers: ENTETES});
    }
    if (table === 'demander_retrait') {
      etat.accord = {...etat.accord, retrait_demande_le: ENVOI};
      etat.tablettes = [];
      return route.fulfill({status: 204, headers: ENTETES});
    }
    const relies = etat.relies || etat.copies.map(c => c.enfant_gid);
    etat.tablettes ||= relies.length ? [{id: 'ap1', relie_le: ENVOI, vu_le: ENVOI, enfants: relies}] : [];
    if (table === 'effacer_enfant') {
      const gid = q.postDataJSON().p_gid;
      etat.copies = etat.copies.filter(c => c.enfant_gid !== gid);
      etat.demandes = (etat.demandes || []).filter(d => d.enfant_gid !== gid);
      etat.tablettes = etat.tablettes
        .map(t => ({...t, enfants: t.enfants.filter(g => g !== gid)}))
        .filter(t => t.enfants.length);
      return route.fulfill({status: 204, headers: ENTETES});
    }
    if (table === 'appareil_enfants')
      return repondre(
        200,
        etat.tablettes.flatMap(t => t.enfants.map(g => ({appareil_id: t.id, enfant_gid: g}))),
      );
    if (table === 'creer_code') return repondre(200, CODE);
    if (table === 'demandes') {
      etat.demandes ||= [];
      const enAttente = etat.demandes.filter(d => d.statut === 'en_attente');
      if (q.method() === 'POST') {
        const lignes = q.postDataJSON();
        if (lignes.some(l => enAttente.some(d => d.cible_id === l.cible_id)))
          return repondre(409, {code: '23505'});
        etat.demandes.push(...lignes.map(l => ({...l, statut: 'en_attente'})));
        return route.fulfill({status: 201, headers: ENTETES});
      }
      const traces = etat.demandes.filter(d => d.statut === 'appliquee' && d.type === 'recompense');
      if (q.method() !== 'PATCH')
        return repondre(200, searchParams.get('statut') === 'eq.appliquee' ? traces : enAttente);
      const visee = etat.demandes.find(d => `eq.${d.id}` === searchParams.get('id'));
      if (visee.statut !== 'en_attente') return repondre(400, {code: '23514'});
      Object.assign(visee, q.postDataJSON());
      return repondre(200, [{id: visee.id}]);
    }
    if (['accepter-invitation', 'recover'].includes(table)) {
      etat.sansCompte = [table, q.postDataJSON(), searchParams.toString()];
      return etat.refusSansCompte ? repondre(etat.refusSansCompte, {}) : repondre(200, {});
    }
    if (table === 'mes_parents') return etat.moi ? repondre(200, etat.moi) : repondre(404, {});
    if (etat.moi && ['retirer_parent', 'supprimer_mon_compte'].includes(table)) {
      (etat.gestes ||= []).push([table, q.postDataJSON()]);
      if (etat.refusGeste) return repondre(400, {message: etat.refusGeste});
      if (table === 'retirer_parent') etat.moi = {...etat.moi, autres: 0, parents: []};
      return route.fulfill({status: 204, headers: ENTETES});
    }
    if (table === 'mes_invitations') return etat.inv ? repondre(200, etat.inv) : repondre(404, {});
    if (etat.inv && ['creer_invitation_parent', 'confirmer_parent', 'annuler_invitation'].includes(table)) {
      const r = etat.repondreInv(table, q.postDataJSON());
      return r.refus ? repondre(400, {message: r.refus}) : repondre(200, r.donnees ?? null);
    }
    if (table === 'mes_defis') return etat.dfs ? repondre(200, etat.dfs) : repondre(404, {});
    if (table === 'mes_groupes') return etat.gf ? repondre(200, etat.gf) : repondre(404, {});
    if (etat.gf && /_grande_famille$|_defi$|^partager_enfant$|^renommer_groupe$/.test(table)) {
      const r = etat.repondreGf(table, q.postDataJSON());
      return r.refus ? repondre(400, {message: r.refus}) : repondre(200, r.donnees ?? null);
    }
    if (table === 'reglages') {
      etat.reglages ||= fauxReglages('parent');
      const r = etat.reglages.repondre(q.method(), q.url(), q.postDataJSON());
      return r.donnees === null
        ? route.fulfill({status: r.statut, headers: ENTETES})
        : repondre(r.statut, r.donnees);
    }
    if (table === 'appareils') {
      const vise = searchParams.get('id')?.replace('eq.', '');
      if (q.method() !== 'PATCH') return repondre(200, etat.tablettes);
      const retirees = etat.tablettes.filter(t => t.id === vise);
      etat.tablettes = etat.tablettes.filter(t => t.id !== vise);
      return repondre(
        200,
        retirees.map(t => ({id: t.id})),
      );
    }
    const voulus = searchParams.get('enfant_gid');
    return repondre(
      200,
      etat.copies.filter(c => !voulus || voulus.includes(c.enfant_gid)),
    );
  });
  return recues;
}

export async function connecter(page) {
  await page.click('[data-act="fa-ouvrir"]');
  await page.fill('#fa-mail', PARENT.email);
  await page.fill('#fa-mdp', PARENT.motDePasse);
  await page.click('#fa-form button[type=submit]');
}
/* Ouvrir un enfant depuis l'accueil, une de ses rubriques, ou « Tablettes et compte ». */
export const ouvrirEnfant = (page, n = 0) => page.locator('#sf-body .sfk').nth(n).click();
export const ouvrirRubrique = (page, id) => page.click(`#sf-body [data-act="fa-rub"][data-v="${id}"]`);
/* La fenêtre « Mon compte » de l'en-tête : adresse, mot de passe, déconnexion. */
export const ouvrirMonCompte = page => page.click('#sf-moi');
export const ouvrirCompte = page => page.click('#sf-body [data-act="fa-compte"]');
