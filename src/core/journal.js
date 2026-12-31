/* Le journal des étoiles : les lignes qui expliquent le total d'un enfant (docs/conception-journal-etoiles.md).
   Il est dérivé des données, jamais enregistré. Les écrans gardent `stars()` : le calculer à chaque affichage serait
   trop lent. `totaux(journal(k, malus), coef)` redonne exactement `stars()`, `detailEtoiles` et les pièces.
   Un identifiant est construit à partir de ce que la ligne décrit ; il est unique chez un enfant (la clé complète est
   gid + id). Recevoir deux fois la même ligne revient à l'écrire deux fois au même endroit. */
import {PIECES_PAR_ETOILE} from '../data/programme.js';
import {iso, today} from './dates.js';
import {coefMalus, mv} from './malus.js';
import {plan} from './memorisation.js';
import {gainsDuPlan, jourDeRecitation, joursSuivants} from './missions.js';
import {vues} from './plans.js';

/**
 * Ce qu'une journée passée a rapporté (voir acquis.js).
 * @typedef {{e?: Object<string, 1>, p?: Object<string, number>, f?: 1}} Acquis
 *
 * @typedef {{d: string, at: number, n: number, s?: number}} Recitation
 *
 * Un plan : ses réglages (`s.pid` le nomme), ses journées et ses récitations.
 * @typedef {{s: {pid: string}, d: Object<string, {g?: Acquis}>, rec: ?Recitation, old: Recitation[]}} Plan
 *
 * L'enfant : le plan affiché, ses autres plans dans `pl`, et ce qui est à lui, pas à un plan.
 * @typedef {Plan & {gid: string, pl?: Plan[], bonus?: number, prix?: {id: string, v: number, at: number}[],
 *   rw: {req: Object[], got: Object[]}, ba: {got: Object[], conv: Object[], creq: Object[]}}} Enfant
 *
 * @typedef {'mission'|'journee'|'recitation'|'suite'|'bonus'|'prix'|'action'|'habitude'|'conversion'|
 *   'conversion_demandee'|'recompense'|'recompense_demandee'|'malus'} Type
 *
 * `valeur` est négative pour une dépense ou un retrait ; `date` est vide et `at` vaut 0 quand rien n'est enregistré.
 * @typedef {{id: string, type: Type, monnaie: 'etoile'|'piece', valeur: number, date: string, at: number,
 *   source: Object<string, string|number>}} Ligne
 */

const leJour = at => (at && !Number.isNaN(new Date(at).getTime()) ? iso(new Date(at)) : '');
const retrait = n => 0 - n; // jamais -0

/**
 * @param {Enfant} k
 * @param {Object<string, Object<string, Object>>} [malus] les malus de la famille, par gid (`store.fam.malus`)
 * @param {string} [T] aujourd'hui
 * @returns {Ligne[]}
 */
export function journal(k, malus = {}, T = today()) {
  const lignes = [],
    pris = new Set();
  const ligne = (base, type, monnaie, valeur, date, source, at = 0) => {
    let id = base;
    /* deux récitations sans heure, ou une ligne en double dans des données abîmées : stars() les compte toutes */
    for (let i = 2; pris.has(id); i++) id = `${base}-${i}`;
    pris.add(id);
    lignes.push({id, type, monnaie, valeur, date, at, source});
  };

  for (const v of vues(k)) {
    const P = plan(v, T),
      pid = v.s.pid;
    for (const [d, g] of gainsDuPlan(v, P, T)) {
      for (const t of Object.keys(g.etoiles))
        ligne(`m-${pid}-${d}-${t}`, 'mission', 'etoile', 1, d, {plan: pid, tache: t});
      for (const [t, n] of Object.entries(g.pieces))
        ligne(`m-${pid}-${d}-${t}`, 'mission', 'piece', n, d, {plan: pid, tache: t});
      if (g.fleur) ligne(`f-${pid}-${d}`, 'journee', 'etoile', 2, d, {plan: pid});
    }
    /* les anciennes d'abord : la récitation en cours garde son identifiant quand elle est rangée après elles */
    for (const r of [...v.old, v.rec]) {
      if (!r) continue;
      const cle = `${pid}-${r.at}-${r.n}`,
        jour = jourDeRecitation(r),
        source = {plan: pid, sourate: r.n};
      ligne(`r-${cle}`, 'recitation', 'etoile', 10, jour, source, r.at);
      /* les jours suivants, numérotés : ils sont acquis à la validation, dont ils gardent le jour */
      const n = r === v.rec ? joursSuivants(r, P) : r.s || 0;
      for (let i = 1; i <= n; i++) ligne(`s-${cle}-${i}`, 'suite', 'etoile', 2, jour, source, r.at);
    }
  }

  if (k.bonus) ligne('b-reprise', 'bonus', 'etoile', k.bonus, '', {});
  for (const x of k.prix || []) ligne(`d-${x.id}`, 'prix', 'etoile', x.v, leJour(x.at), {defi: x.id}, x.at);

  for (const x of k.ba.got) {
    const habitude = x.h ? {h: x.h, jr: x.jr || ''} : {};
    ligne(`g-${x.id}`, x.h ? 'habitude' : 'action', 'piece', x.n, x.jr || leJour(x.at), habitude, x.at);
  }
  const depense = (liste, prefixe, type, monnaie, prix) => {
    for (const x of liste)
      ligne(`${prefixe}-${x.id}`, type, monnaie, retrait(x[prix]), leJour(x.at), {}, x.at);
  };
  depense(k.ba.conv, 'c', 'conversion', 'piece', 'p');
  depense(k.ba.creq, 'c', 'conversion_demandee', 'piece', 'p');
  depense(k.rw.got, 'w', 'recompense', 'etoile', 'c');
  depense(k.rw.req, 'w', 'recompense_demandee', 'etoile', 'c');

  /* la valeur d'un malus est gardée sans le coefficient, qui s'applique à la somme */
  for (const [id, e] of Object.entries(malus[k.gid] || {}))
    if (!e.x) ligne(`x-${id}`, 'malus', 'etoile', retrait(mv(e)), e.d || '', {}, e.at || 0);

  return lignes;
}

/**
 * Additionne un journal. Les quatre règles qui portent sur des totaux sont ici : le plafond des conversions, le
 * coefficient des malus arrondi sur la somme, les étoiles disponibles jamais sous 0 et la dette.
 * @param {Ligne[]} lignes
 * @param {number} [coef] le coefficient des malus (`store.mco.c`)
 */
export function totaux(lignes, coef = 0) {
  const somme = {},
    taches = {};
  let gagnees = 0;
  for (const l of lignes) {
    somme[l.type] = (somme[l.type] || 0) + l.valeur;
    if (l.type === 'mission' && l.monnaie === 'etoile')
      taches[l.source.tache] = (taches[l.source.tache] || 0) + 1;
    if (l.monnaie === 'piece' && ['mission', 'action', 'habitude'].includes(l.type)) gagnees += l.valeur;
  }
  const s = type => somme[type] || 0,
    converties = Math.min(retrait(s('conversion')), gagnees),
    detail = {
      taches,
      fleurs: s('journee'),
      recitations: lignes.filter(l => l.type === 'recitation').length,
      recit: s('recitation') + s('suite'),
      bonus: s('bonus'),
      prix: s('prix'),
      converties: Math.floor(converties / PIECES_PAR_ETOILE),
    };
  const earned =
      Object.values(taches).reduce((a, n) => a + n, 0) +
      detail.fleurs +
      detail.recit +
      detail.bonus +
      detail.prix +
      detail.converties,
    spent = retrait(s('recompense')),
    held = retrait(s('recompense_demandee')),
    mal = Math.floor(retrait(s('malus')) * coefMalus(coef)),
    reste = earned - spent - held;
  return {
    earned,
    spent,
    held,
    mal,
    avail: Math.max(0, reste - mal),
    dette: Math.max(0, mal - Math.max(0, reste)),
    detail,
    pieces: {
      gagnees,
      converties,
      reservees: retrait(s('conversion_demandee')),
      possedees: gagnees - converties,
    },
  };
}
