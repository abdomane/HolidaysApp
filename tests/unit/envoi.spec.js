// Envoyer aux parents la copie des enfants reliés : quand, combien de fois, et ce qui se passe en cas de refus.
import {expect, test} from '@playwright/test';
import {enfant} from '../fixtures/jeux.js';

const A = 'GIDTEST000k1';
const B = 'GIDTEST000k2';
const accepte = {ok: true, statut: 201};
const MINUTE = 60000;
const coupe = {ok: false, statut: 0};

/* Une tablette de deux enfants, une fausse liaison, et une horloge avancée à la main. */
async function monter({relies = [A], repondre = () => accepte, reglages = null, ...plus} = {}) {
  const {envoi} = await import('../../src/sync/supabase/envoi.js');
  const store = {
    pin: '9876',
    kids: [enfant('k1', 'Enfant A'), enfant('k2', 'Enfant B')],
    fam: {malus: {}, defis: {}},
    mty: [],
  };
  const t = {
    store,
    liaison: {valide: true, appareil: 'ap1', enfants: relies},
    recues: [],
    etats: 0,
    repondre,
    demandes: [],
    reponses: [],
    enregistre: true,
    gains: [],
    heure: 1000,
    cachee: false,
    lectures: 0,
  };
  let suite = null;
  t.e = envoi(
    {
      etat: () => t.liaison,
      envoyer: async copie => {
        t.recues.push(copie);
        return t.repondre(copie);
      },
      demandes: async () => {
        t.lectures++;
        await t.retenue;
        return t.demandes ? {ok: true, statut: 200, donnees: t.demandes} : {ok: false, statut: 0};
      },
      repondre: async (id, statut) => {
        t.reponses.push([id, statut]);
        return t.repond || {ok: true, statut: 204};
      },
    },
    () => store,
    {
      maintenant: () => t.heure,
      cachee: () => t.cachee,
      hasard: () => 0, // le décalage au hasard est vérifié à part
      dans: (f, ms) => (suite = {f, ms}),
      annuler: () => (suite = null),
      enregistrer: () => t.enregistre,
      reglages,
      ...plus,
    },
  );
  t.e.surEtat(() => t.etats++);
  t.e.surReponses(r => t.gains.push(...r.map(x => [x.kid.gid, x.pieces])));
  /* retient la lecture des demandes ; renvoie de quoi la laisser finir */
  t.lireDemandes = () => {
    let finir;
    t.retenue = new Promise(ok => (finir = ok));
    return finir;
  };
  t.prevu = () => suite?.ms ?? null;
  t.passer = async () => {
    const {f} = suite;
    suite = null;
    await f();
  };
  return t;
}

test('seuls les enfants reliés partent, sans le code parent', async () => {
  const t = await monter();
  await t.e.maintenant();
  expect(t.recues.map(c => c.enfant_gid)).toEqual([A]);
  expect(JSON.stringify(t.recues)).not.toContain('9876');
  expect(t.e.etat()).toEqual({le: 1000, erreur: '', refus: []});
  expect(t.etats).toBe(1);
});

/* La base accepte une copie sans regarder la version de l'accord : c'est la tablette qui retient les données nouvelles. */
test('sans le nouvel accord connu, la déclaration et les sourates connues ne partent pas', async () => {
  let accord = false;
  const nouvelles = /"(dem|conn|reprise)"/;
  for (const plus of [{}, {accordComplet: () => accord}]) {
    const t = await monter(plus);
    Object.assign(t.store.kids[0], {conn: [114], dem: {at: 1000, n: 59, a: 1, b: 24, s: 0}});
    await t.e.maintenant();
    expect(t.recues).toHaveLength(1); // le reste part comme avant
    expect(JSON.stringify(t.recues)).not.toMatch(nouvelles);
    if (!plus.accordComplet) continue;
    accord = true;
    await t.e.maintenant();
    expect(t.recues[1].contenu).toMatchObject({reprise: 1, enfant: {conn: [114], dem: {n: 59}}});
    /* l'accord n'est plus valable : la copie suivante, sans ces données, remplace celle en ligne */
    accord = false;
    await t.e.maintenant();
    expect(t.recues).toHaveLength(3);
    expect(JSON.stringify(t.recues[2])).not.toMatch(nouvelles);
  }
});

test('une copie inchangée n’est pas renvoyée, une copie modifiée l’est', async () => {
  const t = await monter({relies: [A, B]});
  await t.e.maintenant();
  await t.e.maintenant();
  expect(t.recues).toHaveLength(2);
  t.store.kids[1].bonus = 3;
  await t.e.maintenant();
  expect(t.recues.map(c => c.enfant_gid)).toEqual([A, B, B]);
});

test('plusieurs enregistrements rapprochés donnent un seul envoi', async () => {
  const t = await monter();
  t.e.bientot();
  t.e.bientot();
  expect(t.recues).toHaveLength(0);
  expect(t.prevu()).toBe(5000);
  await t.passer();
  expect(t.recues).toHaveLength(1);
});

test('après un envoi, la prochaine vérification est prévue dans un quart d’heure', async () => {
  const t = await monter();
  await t.e.maintenant();
  expect(t.prevu()).toBe(15 * MINUTE);
  t.store.kids[0].bonus = 1; // enregistré sans prévenir
  await t.passer();
  expect(t.recues).toHaveLength(2);
});

test('tablette non reliée, ou liaison perdue : rien ne part et rien n’est prévu', async () => {
  const t = await monter();
  for (const l of [null, {...t.liaison, valide: false}]) {
    t.liaison = l;
    t.e.bientot();
    await t.e.maintenant();
    expect(t.prevu()).toBe(null);
  }
  expect(t.recues).toEqual([]);
});

test('coupure ou panne : l’envoi est repris, puis l’erreur disparaît', async () => {
  for (const [statut, erreur] of [
    [0, 'reseau'],
    [500, 'serveur'],
    [429, 'serveur'],
  ]) {
    const t = await monter({repondre: () => ({ok: false, statut})});
    await t.e.maintenant();
    expect(t.e.etat()).toEqual({le: 0, erreur, refus: []});
    t.repondre = () => accepte;
    await t.passer();
    expect(t.recues).toHaveLength(2);
    expect(t.e.etat().erreur).toBe('');
  }
});

test('un refus vise un seul enfant, et n’est pas répété tant que rien ne change', async () => {
  const t = await monter({
    relies: [A, B],
    repondre: c => (c.enfant_gid === A ? {ok: false, statut: 403} : accepte),
  });
  await t.e.maintenant();
  await t.passer();
  expect(t.recues.map(c => c.enfant_gid)).toEqual([A, B]);
  expect(t.e.etat()).toEqual({le: 1000, erreur: 'refus', refus: [A]});
  t.store.kids[0].bonus = 1;
  await t.passer();
  expect(t.recues).toHaveLength(3);
});

test('un enregistrement pendant l’envoi n’est pas perdu', async () => {
  const t = await monter();
  t.repondre = () => {
    if (t.recues.length === 1) {
      t.store.kids[0].bonus = 1;
      t.e.bientot();
    }
    return accepte;
  };
  await t.e.maintenant();
  expect(t.prevu()).toBe(5000);
  await t.passer();
  expect(t.recues.map(c => c.contenu.enfant.bonus)).toEqual([0, 1]);
});

test('deux envois ne se croisent jamais', async () => {
  const t = await monter();
  let finir;
  t.repondre = () => new Promise(ok => (finir = () => ok(accepte)));
  const premier = t.e.maintenant();
  await t.e.maintenant();
  await expect.poll(() => t.recues.length).toBe(1);
  expect(t.recues).toHaveLength(1);
  finir();
  await premier;
  expect(t.recues).toHaveLength(1);
});

test('nouvelle liaison : tout repart, et l’ancien état est oublié', async () => {
  const t = await monter({repondre: () => ({ok: false, statut: 403})});
  await t.e.maintenant();
  t.liaison = {...t.liaison, appareil: 'ap2'};
  t.repondre = () => accepte;
  await t.e.maintenant();
  expect(t.recues).toHaveLength(2);
  expect(t.e.etat()).toEqual({le: 1000, erreur: '', refus: []});
});

test('un profil pas encore créé ne part pas', async () => {
  const t = await monter();
  t.store.kids[0].ok = false;
  await t.e.maintenant();
  expect(t.recues).toEqual([]);
});

/* Les réponses données par un parent sur son téléphone. */
const attend = id => ({id, t: 'Lit', k: 'lit', c: 2, note: '', at: 1, h: 'ha1', jr: '2026-12-24'});
const pieces = req => ({list: [], req, got: [], conv: [], creq: []});
const demande = (id, gid, cible, decision = 'accepter') => ({
  id,
  enfant_gid: gid,
  type: 'habitude',
  decision,
  cible_id: cible,
});
async function avecDemandes(plus) {
  const t = await monter(plus);
  t.store.kids[0].ba = pieces([attend('h1'), attend('h2')]);
  t.demandes = [demande('d1', A, 'h1'), demande('d2', A, 'h2', 'refuser')];
  return t;
}

test('une réponse est appliquée, puis la copie part à jour, puis le parent est prévenu', async () => {
  const t = await avecDemandes();
  t.repondre = () => {
    expect(t.reponses).toEqual([]);
    return accepte;
  };
  await t.e.maintenant();
  const {req, got} = t.recues[0].contenu.enfant.ba;
  expect([req.length, got.map(g => [g.id, g.n])]).toEqual([0, [['h1', 2]]]);
  expect(t.reponses).toEqual([
    ['d1', 'appliquee'],
    ['d2', 'appliquee'],
  ]);
  expect(t.gains).toEqual([
    [A, 2],
    [A, 0],
  ]);
});

test('réponse au serveur perdue : la demande revient, sans pièce en double', async () => {
  const t = await avecDemandes();
  t.repond = {ok: false, statut: 0};
  await t.e.maintenant();
  t.repond = null;
  await t.passer();
  expect(t.store.kids[0].ba.got).toHaveLength(1);
  expect(t.reponses.slice(2)).toEqual([
    ['d1', 'appliquee'],
    ['d2', 'appliquee'],
  ]);
  expect(t.gains).toHaveLength(2);
});

test('rien n’est annoncé comme appliqué si la tablette n’a pas pu enregistrer, ou si la copie n’est pas partie', async () => {
  const t = await avecDemandes();
  t.enregistre = false;
  await t.e.maintenant();
  expect(t.reponses).toEqual([]);
  t.enregistre = true;
  t.store.kids[0].bonus = 1;
  t.repondre = () => ({ok: false, statut: 500});
  await t.passer();
  expect(t.reponses).toEqual([]);
  t.repondre = () => accepte;
  await t.passer();
  expect(t.reponses).toHaveLength(2);
});

test('la demande d’un enfant non relié est ignorée, et des demandes illisibles n’arrêtent pas l’envoi', async () => {
  const t = await monter();
  t.store.kids[1].ba = pieces([attend('h9')]);
  t.demandes = [demande('d9', B, 'h9')];
  await t.e.maintenant();
  expect(t.store.kids[1].ba.req).toHaveLength(1);
  expect(t.reponses).toEqual([]);
  t.demandes = null;
  t.store.kids[0].bonus = 1;
  await t.passer();
  expect(t.recues).toHaveLength(2);
  expect(t.e.etat().erreur).toBe('');
});

test('des données restaurées pendant la lecture des demandes : la réponse va dans les nouvelles', async () => {
  const t = await avecDemandes();
  const anciennes = t.store.kids[0];
  const lire = t.lireDemandes();
  const envoi = t.e.maintenant();
  t.store.kids[0] = {...enfant('k1', 'Enfant A'), ba: pieces([attend('h1')])};
  lire();
  await envoi;
  expect(anciennes.ba.got).toEqual([]);
  expect(t.store.kids[0].ba.got).toHaveLength(1);
});

test('pannes de suite : les essais s’espacent jusqu’au quart d’heure, sans rien perdre', async () => {
  const t = await monter({repondre: () => coupe});
  t.e.bientot();
  const delais = [];
  for (let i = 0; i < 7; i++) {
    await t.passer();
    delais.push(t.prevu() / MINUTE);
  }
  expect(delais).toEqual([1, 2, 4, 8, 15, 15, 15]);
  t.repondre = () => accepte;
  await t.passer();
  expect(t.recues).toHaveLength(8);
  expect(t.e.etat().erreur).toBe('');
  expect(t.prevu()).toBe(15 * MINUTE);
});

test('une lecture en panne est aussi retentée plus tôt', async () => {
  const t = await monter();
  t.demandes = null;
  await t.e.maintenant();
  expect(t.prevu()).toBe(MINUTE);
});

test('application cachée : rien n’est prévu, et la cacher n’envoie rien sans changement', async () => {
  const t = await monter();
  await t.e.maintenant();
  t.cachee = true;
  await t.e.cacher();
  await t.e.retour();
  await t.e.retour({reseau: true});
  expect([t.lectures, t.prevu()]).toEqual([1, null]);
});

test('application cachée : un changement en attente part, une fois', async () => {
  const t = await monter();
  await t.e.maintenant();
  t.store.kids[0].bonus = 1;
  t.e.bientot();
  t.cachee = true;
  await t.e.cacher();
  expect(t.recues).toHaveLength(2);
  expect(t.prevu()).toBe(null);
});

test('application cachée en panne : le changement est retenté, de plus en plus tard', async () => {
  const t = await monter({repondre: () => coupe});
  t.e.bientot();
  t.cachee = true;
  await t.e.cacher();
  expect(t.prevu()).toBe(MINUTE);
  await t.passer();
  expect(t.prevu()).toBe(2 * MINUTE);
  t.repondre = () => accepte;
  await t.passer();
  expect(t.prevu()).toBe(null);
});

test('des retours rapprochés ne donnent pas d’autre échange, sauf s’il y a à envoyer', async () => {
  const t = await monter();
  await t.e.retour(); // le premier
  t.heure += 20000;
  await t.e.retour();
  await t.e.retour({reseau: true});
  expect(t.lectures).toBe(1);
  expect(t.prevu()).toBe(15 * MINUTE - 20000); // le rythme reste celui du dernier échange
  t.e.bientot();
  await t.e.retour();
  expect(t.lectures).toBe(2);
  t.heure += MINUTE;
  await t.e.retour();
  expect(t.lectures).toBe(3);
});

test('le réseau qui revient après un échec n’attend pas', async () => {
  const t = await monter();
  t.demandes = null;
  await t.e.maintenant();
  await t.e.retour();
  expect(t.lectures).toBe(1);
  await t.e.retour({reseau: true});
  expect(t.lectures).toBe(2);
});

/* Des listes toujours à envoyer ; panne : l'envoi échoue ; suite : une place vient de se libérer. */
const listes = etat => ({
  lire: async () => ({ok: true, statut: 200, donnees: []}),
  comparer: () => ({change: false, envois: [{}]}),
  envoyer: async () => false,
  enPanne: () => etat.panne,
  aSuivre: () => etat.suite,
});

test('une place libérée dans une liste : ce qui attendait part quelques secondes après', async () => {
  const etat = {panne: false, suite: true};
  const t = await monter({reglages: listes(etat)});
  await t.e.maintenant();
  expect(t.prevu()).toBe(5000);
  etat.suite = false;
  await t.passer();
  expect(t.prevu()).toBe(15 * MINUTE);
});

test('une liste qui ne part pas est renvoyée plus tôt, même application cachée', async () => {
  const etat = {panne: true, suite: false};
  const t = await monter({reglages: listes(etat)});
  t.e.bientot();
  t.cachee = true;
  await t.e.cacher();
  expect(t.prevu()).toBe(MINUTE);
  etat.panne = false;
  await t.passer();
  expect(t.prevu()).toBe(null);
});
