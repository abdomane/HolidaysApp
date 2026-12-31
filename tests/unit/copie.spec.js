// La copie d'un enfant envoyée aux parents : ce qu'elle contient, et surtout ce qu'elle ne contient jamais.
import {expect, test} from '@playwright/test';
import {INSTANT, defi, enCours, enfant, grandeFamille, jour, journee, malus} from '../fixtures/jeux.js';

const charger = () => import('../../src/core/copie.js');

/* Une tablette où chaque chose interdite porte une « sentinelle » qu'on recherche ensuite dans la copie. */
function tablette() {
  const moi = enfant('k1', 'Enfant A', {jours: {[jour(19)]: journee()}});
  moi.pl = [
    {
      s: {...moi.s, pid: 'planancien', name: 'Enfant A', pin: 'SENTINELLE-pin-plan'},
      d: {},
      rec: null,
      old: [],
    },
  ];
  moi.s.secretInconnu = 'SENTINELLE-champ-inconnu';
  moi.jetonInconnu = 'SENTINELLE-champ-enfant';
  const soeur = enfant('k2', 'SENTINELLE-fratrie', {jours: {[jour(19)]: journee()}});
  soeur.bonus = 7;
  return {
    v: 3,
    lang: 'fr',
    pin: 'SENTINELLE-pin',
    cur: 'k1',
    kids: [moi, soeur],
    sync: {url: 'https://SENTINELLE-base.exemple.invalid', fam: 'SENTINELLEclefamille1234', last: 1},
    mty: [{id: 'm1', k: '', t: 'Motif de la famille', v: 2}],
    fam: {
      malus: {
        [moi.gid]: {
          mal1: malus('mal1aaaa', 3),
          mal2: {...malus('mal2aaaa', 9), x: 1, t: 'SENTINELLE-efface'},
        },
        [soeur.gid]: {mal3: {...malus('mal3aaaa', 5), t: 'SENTINELLE-malus-soeur'}},
      },
      defis: {
        defimoi1: defi('defimoi1', 'c', [moi.gid, soeur.gid], {
          fin: {
            at: 1,
            ok: true,
            w: [soeur.gid, moi.gid],
            cl: [
              [soeur.gid, 1, 33],
              [moi.gid, 0.5, 12],
            ],
          },
        }),
        defiautre: defi('defiautre', 'c', [soeur.gid], {t: 'SENTINELLE-defi-autre'}),
        defisuppr: defi('defisuppr', 'c', [moi.gid], {t: 'SENTINELLE-defi-efface', x: 1}),
      },
      enfants: {GIDAILLEURS01: {p: {n: 'SENTINELLE-autre-tablette', g: 'm', th: 'ocean'}, j: {}, u: 1}},
      dirty: {'malus/SENTINELLE/x': 1},
    },
  };
}

test('la copie nomme son enfant et la version du format', async () => {
  const {copieEnfant} = await charger();
  const store = tablette();
  const c = copieEnfant(store.kids[0], store);
  expect([c.enfant_gid, c.version_format]).toEqual([store.kids[0].gid, 3]);
  expect(c.contenu.enfant.s.name).toBe('Enfant A');
  expect(c.contenu.enfant.pl.map(p => p.s.pid)).toEqual(['planancien']);
  expect(c.contenu.motifs.map(m => m.t)).toEqual(['Motif de la famille']);
  // le téléphone ne propose que ce que cette tablette sait appliquer
  expect(c.contenu.reponses).toEqual(['habitude', 'action', 'conversion', 'recompense']);
});

test('ni code parent, ni clé, ni adresse, ni autre enfant ne partent', async () => {
  const {copieEnfant} = await charger();
  const store = tablette();
  const texte = JSON.stringify(copieEnfant(store.kids[0], store));
  expect(texte.match(/SENTINELLE[-\w]*/g)).toBeNull();
});

test('seuls les malus et les défis de cet enfant partent, sans les résultats des autres', async () => {
  const {copieEnfant} = await charger();
  const store = tablette();
  const [moi, soeur] = store.kids;
  const {malus: mal, defis} = copieEnfant(moi, store).contenu;
  expect(Object.keys(mal)).toEqual(['mal1']);
  expect(Object.keys(defis)).toEqual(['defimoi1']);
  // les participants restent (identifiants seuls), mais pas le résultat de l'autre
  expect(defis.defimoi1.k).toEqual([moi.gid, soeur.gid]);
  expect(defis.defimoi1.fin.w).toEqual([moi.gid]);
  expect(defis.defimoi1.fin.cl).toEqual([[moi.gid, 0.5, 12]]);
});

test('modifier la copie ne touche pas la tablette', async () => {
  const {copieEnfant} = await charger();
  const store = tablette();
  const avant = JSON.stringify(store);
  const {contenu} = copieEnfant(store.kids[0], store);
  contenu.enfant.s.name = 'changé';
  contenu.enfant.d = {};
  contenu.defis.defimoi1.k.push('GIDPLUS00001');
  contenu.motifs[0].v = 20;
  expect(JSON.stringify(store)).toBe(avant);
});

test('un enfant sans malus, sans défi et sans autre plan donne une copie complète', async () => {
  const {copieEnfant} = await charger();
  const k = enfant('k1', 'Enfant A');
  const c = copieEnfant(k, {fam: {malus: {}, defis: {}}, mty: []});
  expect([c.contenu.malus, c.contenu.defis, c.contenu.motifs, c.contenu.enfant.pl]).toEqual([{}, {}, [], []]);
});

test('le téléphone retrouve les mêmes étoiles, badges et pièces qu’à la tablette', async () => {
  const {copieEnfant} = await charger();
  const {plan} = await import('../../src/core/memorisation.js');
  const {badges, detailEtoiles, stars} = await import('../../src/core/etoiles.js');
  const {malusSum} = await import('../../src/core/malus.js');
  const {libres, possedees} = await import('../../src/core/pieces.js');

  const riche = enCours();
  const k = riche.kids[0];
  k.ba = {list: [], req: [], got: [{id: 'gain1aaaa', t: 'x', k: '', n: 9, at: INSTANT}], conv: [], creq: []};
  k.pl = [
    {s: {...k.s, pid: 'planavant', start: '2026-10-17', end: '2026-10-30'}, d: {'2026-10-18': journee()}},
  ];
  Object.assign(k.pl[0], {rec: null, old: []});

  for (const store of [riche, grandeFamille()])
    for (const tabletteKid of store.kids) {
      const fam = {malus: {}, defis: {}, ...store.fam};
      const {enfant_gid: gid, contenu} = JSON.parse(JSON.stringify(copieEnfant(tabletteKid, {fam, mty: []})));
      const telephone = contenu.enfant;
      const mesure = (e, m) => ({
        stars: stars(e, plan(e), m),
        detail: detailEtoiles(e, plan(e)),
        badges: badges(e, plan(e)),
        pieces: e.ba ? [possedees(e), libres(e)] : null,
      });
      expect(mesure(telephone, malusSum({[gid]: contenu.malus}, gid))).toEqual(
        mesure(tabletteKid, malusSum(fam.malus, gid)),
      );
    }
});
