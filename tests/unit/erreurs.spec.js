// Les rapports d'erreurs techniques : ce qui peut partir, et quand. Aucune demande ne sort de la machine.
import {readFileSync} from 'node:fs';
import {expect, test} from '@playwright/test';
import {DEMARRAGE, ECRANS, TYPES, rapport} from '../../src/core/erreurs.js';
import {CLE_ERREURS, CLE_REFUS, PAR_JOUR, signalement} from '../../src/sync/supabase/erreurs.js';
import {PROJETS, rapportsOuverts} from '../../src/sync/supabase/projets.js';

const SCRIPT = 'https://zahrati.app/assets/index-AbCd1234.js';
const SECRETS = /yasmine|mulk|ABCDEFGH2345|الملك/i;
const MESSAGE = `Yasmine n’a pas fini Al-Mulk (الملك), code ABCDEFGH2345 ${SCRIPT}:777:888`;
/* Une erreur comme Chrome la présente : le message est aussi au début de la pile. */
function erreur(Type, message, cadres) {
  const e = new Type(message);
  e.stack = [`${e.name}: ${message}`, ...cadres.map(c => `    at ${c}`)].join('\n');
  return e;
}
const chezNous = (message = MESSAGE, endroit = '12:3456') =>
  erreur(TypeError, message, ['JSON.parse (<anonymous>)', `lire (${SCRIPT}:${endroit})`, `${SCRIPT}:1:2`]);

test.describe('le nettoyage', () => {
  test('le message ne part jamais : type, écran, ligne et colonne seulement', () => {
    const r = rapport({erreur: chezNous(), script: SCRIPT, vue: 'hashr'});
    expect(r).toEqual({ecran: 'sourate', type: 'TypeError', endroit: '12:3456'});
  });
  test('un type inventé devient « autre », une vue inconnue « demarrage »', () => {
    const e = chezNous();
    e.name = 'Yasmine';
    for (const vue of [undefined, '#invitation=ABCDEFGH2345', 'constructor', '__proto__'])
      expect(rapport({erreur: e, script: SCRIPT, vue})).toEqual({
        ecran: DEMARRAGE,
        type: 'autre',
        endroit: '12:3456',
      });
  });
  test('Safari et Firefox écrivent la pile autrement', () => {
    const e = new RangeError(MESSAGE);
    e.stack = `lire@${SCRIPT}:3:44\nglobal code@${SCRIPT}:1:2`;
    for (const message of [MESSAGE, '', 'x', 'assets']) {
      e.message = message;
      expect(rapport({erreur: e, script: SCRIPT, vue: 'parent'}).endroit).toBe('3:44');
    }
  });
  test('sans pile, l’endroit vient de l’événement, s’il est dans notre fichier', () => {
    const source = {filename: SCRIPT, lineno: 5, colno: 60};
    expect(rapport({erreur: MESSAGE, source, script: SCRIPT, vue: 'jardin'})).toEqual({
      ecran: 'jardin',
      type: 'autre',
      endroit: '5:60',
    });
  });
  test('une promesse refusée sans rien dire : endroit inconnu', () => {
    for (const raison of [undefined, null, MESSAGE, {message: MESSAGE}])
      expect(rapport({erreur: raison, script: SCRIPT, vue: 'jardin'}).endroit).toBe('inconnu');
  });
  test('ce qui vient d’ailleurs ne nous regarde pas', () => {
    const extension = erreur(TypeError, 'x', ['f (chrome-extension://abcd/a.js:1:2)']);
    expect(rapport({erreur: extension, script: SCRIPT})).toBeNull();
    // « ResizeObserver loop… » et « Script error. » : ni erreur, ni endroit chez nous
    for (const filename of ['https://zahrati.app/', ''])
      expect(
        rapport({erreur: null, source: {filename, lineno: 0, colno: 0}, script: SCRIPT}),
        filename,
      ).toBeNull();
  });
  test('les listes sont celles de la base (migration 17)', () => {
    const sql = readFileSync('supabase/migrations/20270101000017_erreurs.sql', 'utf8');
    const liste = champ =>
      [...sql.match(new RegExp(`${champ} in \\(([^)]*)\\)`))[1].matchAll(/'([^']*)'/g)].map(m => m[1]);
    expect(liste('ecran').sort()).toEqual([DEMARRAGE, ...Object.values(ECRANS)].sort());
    expect(liste('type').sort()).toEqual([...TYPES, 'autre'].sort());
  });
});

/* Une tablette : son stockage, sa date, et la réponse du serveur ({statut}, ou 0 sans réseau). */
function tablette({statut = 204, jour = '2026-12-24'} = {}) {
  const t = {statut, jour, demandes: [], donnees: new Map(), vue: 'jardin'};
  t.coffre = {
    getItem: k => t.donnees.get(k) ?? null,
    setItem: (k, v) => void t.donnees.set(k, String(v)),
    removeItem: k => void t.donnees.delete(k),
  };
  t.demander = async (url, options) => {
    t.demandes.push({url, ...options});
    await t.pendant?.();
    if (!t.statut) throw new TypeError('fetch failed');
    return new Response(t.statut === 204 ? null : JSON.stringify({code: 'PGRST202'}), {status: t.statut});
  };
  t.ouvrir = () => {
    t.r = signalement(PROJETS.test, {
      version: 'abcdef1',
      script: SCRIPT,
      coffre: () => t.coffre,
      demander: t.demander,
      jour: () => t.jour,
    });
    t.r.suivreEcran(() => t.vue);
    return t.r.envoyer();
  };
  t.file = () => JSON.parse(t.donnees.get(CLE_ERREURS) ?? '{"file":[]}').file;
  t.ouvrir();
  return t;
}
const laisserPasser = () => new Promise(r => setTimeout(r, 20));

test.describe('l’envoi', () => {
  test('exactement ce qui part : quatre champs, aucun mot du message, aucune session', async () => {
    const t = tablette();
    t.donnees.set('mesVacances.supabase', JSON.stringify({url: PROJETS.test.url, acces: 'a', suite: 'b'}));
    t.r.noter(chezNous());
    await laisserPasser();
    expect(t.demandes).toHaveLength(1);
    const [{url, method, headers, body}] = t.demandes;
    expect({url, method, headers, body: JSON.parse(body)}).toEqual({
      url: `${PROJETS.test.url}/rest/v1/rpc/signaler_erreur`,
      method: 'POST',
      headers: {apikey: PROJETS.test.cle, 'Content-Type': 'application/json'},
      body: {p_version: 'abcdef1', p_ecran: 'jardin', p_type: 'TypeError', p_endroit: '12:3456'},
    });
    expect(JSON.stringify([t.demandes, [...t.donnees]])).not.toMatch(SECRETS);
    expect(t.file()).toEqual([]);
  });
  test('la même erreur ne part qu’une fois par jour, et dix au plus', async () => {
    const t = tablette();
    for (let i = 0; i < 50; i++) t.r.noter(chezNous());
    await laisserPasser();
    expect(t.demandes).toHaveLength(1);
    for (let i = 1; i < 50; i++) t.r.noter(chezNous('x', `9:${i}`));
    await laisserPasser();
    expect(t.demandes).toHaveLength(PAR_JOUR);
    await t.ouvrir();
    t.r.noter(chezNous());
    await laisserPasser();
    expect(t.demandes, 'un rechargement ne remet pas le compte à zéro').toHaveLength(PAR_JOUR);
    t.jour = '2026-12-25';
    t.r.noter(chezNous());
    await laisserPasser();
    expect(t.demandes).toHaveLength(PAR_JOUR + 1);
  });
  test('hors connexion : gardée, sans essais en boucle, puis envoyée à l’ouverture', async () => {
    const t = tablette({statut: 0});
    t.r.noter(chezNous());
    await laisserPasser();
    expect([t.demandes.length, t.file().length]).toEqual([1, 1]);
    t.statut = 204;
    await t.ouvrir();
    expect([t.demandes.length, t.file().length]).toEqual([2, 0]);
  });
  test('la file ne dépasse jamais dix, et ne garde rien plus de 30 jours', async () => {
    const t = tablette({statut: 0});
    for (const jour of ['2026-12-24', '2026-12-25', '2026-12-26']) {
      t.jour = jour;
      for (let i = 0; i < 9; i++) t.r.noter(chezNous('x', `${jour.slice(-2)}:${i}`));
    }
    await laisserPasser();
    expect(t.file()).toHaveLength(PAR_JOUR);
    t.statut = 204;
    t.demandes.length = 0;
    t.jour = '2027-01-27';
    await t.ouvrir();
    expect(t.demandes).toEqual([]);
  });
  test('fonction absente : une seule demande ce jour-là, et rien n’est gardé', async () => {
    const t = tablette({statut: 404});
    for (let i = 0; i < 5; i++) {
      t.r.noter(chezNous('x', `9:${i}`));
      await laisserPasser();
    }
    await t.ouvrir();
    expect(t.demandes).toHaveLength(1);
    t.jour = '2026-12-25';
    await t.ouvrir();
    expect(t.demandes.length).toBeLessThanOrEqual(2);
  });
  test('opposition : plus aucune demande, et la file est effacée', async () => {
    const t = tablette({statut: 0});
    t.r.noter(chezNous());
    await laisserPasser();
    t.r.regler(false);
    expect(t.r.actif()).toBe(false);
    expect(t.donnees.has(CLE_ERREURS)).toBe(false);
    t.statut = 204;
    t.demandes.length = 0;
    t.r.noter(chezNous('x', '8:8'));
    await t.ouvrir();
    await laisserPasser();
    expect(t.demandes).toEqual([]);
    expect([...t.donnees]).toEqual([[CLE_REFUS, 'non']]);
    t.r.oublier(); // « Tout effacer » ne réactive rien
    expect(t.r.actif()).toBe(false);
    t.r.regler(true);
    t.r.noter(chezNous());
    await laisserPasser();
    expect(t.demandes).toHaveLength(1);
  });
  test('opposition pendant un envoi : les rapports suivants ne partent pas', async () => {
    const t = tablette({statut: 0});
    for (let i = 0; i < 4; i++) t.r.noter(chezNous('x', `9:${i}`));
    await laisserPasser();
    t.statut = 204;
    t.demandes.length = 0;
    t.pendant = () => t.r.regler(false);
    await t.r.envoyer();
    expect(t.demandes).toHaveLength(1);
    expect([...t.donnees]).toEqual([[CLE_REFUS, 'non']]);
  });
  test('stockage refusé, plein ou abîmé, erreur piégée : ni envoi en boucle, ni erreur', async () => {
    const refuse = tablette();
    refuse.coffre.getItem = refuse.coffre.setItem = () => {
      throw new Error('stockage refusé');
    };
    refuse.r.noter(chezNous());
    const plein = tablette();
    plein.coffre.setItem = () => {
      throw new Error('plus de place');
    };
    for (let i = 0; i < 5; i++) plein.r.noter(chezNous('x', `9:${i}`));
    plein.r.regler(false);
    expect(plein.r.actif(), 'le refus tient, même sans pouvoir l’écrire').toBe(false);
    const abime = tablette();
    abime.donnees.set(CLE_ERREURS, '{"file":3}');
    const piege = new Proxy(
      {},
      {
        get: () => {
          throw new Error(MESSAGE);
        },
      },
    );
    abime.r.noter(piege);
    abime.r.noter(chezNous());
    await laisserPasser();
    expect([refuse.demandes.length, plein.demandes.length, abime.demandes.length]).toEqual([0, 0, 1]);
  });
});

test('rien en local ni depuis l’ancienne adresse ; une construction d’essai égarée n’envoie rien', () => {
  const ouverts = [
    ['zahrati.app', 'production', true],
    ['dev.holidaysapp-dev.pages.dev', 'test', true],
    ['abdomane.github.io', 'production', false],
    ['127.0.0.1', 'production', false],
    ['localhost', 'test', false],
    ['zahrati.app', 'test', false],
    ['copie.exemple.test', 'production', false],
  ];
  for (const [hote, version, attendu] of ouverts)
    expect(rapportsOuverts(hote, version), `${hote} ${version}`).toBe(attendu);
});
