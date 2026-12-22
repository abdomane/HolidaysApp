// Envoyer aux parents la copie des enfants reliés : quand, combien de fois, et ce qui se passe en cas de refus.
import {expect, test} from '@playwright/test';
import {enfant} from '../fixtures/jeux.js';

const A = 'GIDTEST000k1';
const B = 'GIDTEST000k2';
const accepte = {ok: true, statut: 201};

/* Une tablette de deux enfants, une fausse liaison, et une horloge avancée à la main. */
async function monter({relies = [A], repondre = () => accepte} = {}) {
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
  };
  let suite = null;
  t.e = envoi(
    {
      etat: () => t.liaison,
      envoyer: async copie => {
        t.recues.push(copie);
        return t.repondre(copie);
      },
    },
    () => store,
    {
      maintenant: () => 1000,
      dans: (f, ms) => (suite = {f, ms}),
      annuler: () => (suite = null),
    },
  );
  t.e.surEtat(() => t.etats++);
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

test('après un envoi, la prochaine vérification est prévue dans une minute', async () => {
  const t = await monter();
  await t.e.maintenant();
  expect(t.prevu()).toBe(60000);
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
