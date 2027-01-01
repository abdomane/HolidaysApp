/* La copie d'un enfant, telle que la tablette l'enverra aux parents (docs/securite/conception-supabase.md, § 6).
   Liste blanche : seul ce qui est nommé ici part. Jamais le code parent, la liaison de la tablette, ni les
   données d'un autre enfant : d'un défi partagé, les autres ne restent que comme identifiants de participants. */

import {coefMalus} from './malus.js';
import {TYPES_DE_REPONSE} from './reponses.js';

/* Ne l'augmenter que si un téléphone plus ancien ne peut plus lire la copie : il la refuserait. */
export const VERSION_FORMAT = 3;

const REGLAGES = 'pid t ta name g theme start end per cdl goal tasks cust pcm types mem rev'.split(' ');
const VALEURS = 'gid bonus prix rw ba ha'.split(' ');
const DEFI = 'id t ty d1 d2 k pr b o'.split(' ');

const prendre = (objet, champs) =>
  Object.fromEntries(champs.filter(c => objet[c] !== undefined).map(c => [c, objet[c]]));
const planDe = (p, complete) => ({
  s: prendre(p.s, REGLAGES),
  d: p.d,
  rec: p.rec,
  old: p.old,
  ...(complete && p.dem && {dem: p.dem}),
});

const vivants = (lignes, garde = () => true) =>
  Object.fromEntries(Object.entries(lignes).filter(([, v]) => !v.x && garde(v)));

function defiDe(d, gid) {
  const fin = d.fin && {
    at: d.fin.at,
    ok: d.fin.ok,
    w: d.fin.w.filter(g => g === gid),
    cl: d.fin.cl.filter(c => c[0] === gid),
  };
  return {...prendre(d, DEFI), fin};
}

/* kid : un enfant de la tablette ; fam, mty et mco : les malus, les défis, les motifs et le coefficient des malus de
   la famille.
   complete : avec ce qu'il faut en plus pour retrouver l'enfant sur une nouvelle tablette, la récitation déclarée et les
   sourates déjà connues. Seulement si la famille a donné l'accord qui les annonce (docs/conception-nouvelle-tablette.md).
   Un champ perdu exprès s'écrit dans tests/unit/reprise.spec.js. */
export function copieEnfant(kid, {fam, mty, mco}, {complete = false} = {}) {
  const contenu = {
    enfant: {
      ...prendre(kid, complete ? [...VALEURS, 'conn'] : VALEURS),
      ...planDe(kid, complete),
      pl: (kid.pl || []).map(p => planDe(p, complete)),
    },
    malus: vivants(fam.malus[kid.gid] || {}),
    defis: Object.fromEntries(
      Object.entries(vivants(fam.defis, d => d.k.includes(kid.gid))).map(([id, d]) => [
        id,
        defiDe(d, kid.gid),
      ]),
    ),
    motifs: mty,
    coefMalus: coefMalus(mco?.c),
    reponses: TYPES_DE_REPONSE,
    reglages: true, // cette version sait recevoir les listes modifiées sur un téléphone
    plans: true, // et les plans de vacances
    acquis: true, // et garde les étoiles de chaque journée passée
    ...(complete && {reprise: 1}), // rien ne manque pour retrouver l'enfant
  };
  /* un aller-retour en texte : ce que la base recevra, sans lien avec les données de la tablette */
  return {enfant_gid: kid.gid, version_format: VERSION_FORMAT, contenu: JSON.parse(JSON.stringify(contenu))};
}
