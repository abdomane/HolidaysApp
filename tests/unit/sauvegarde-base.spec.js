// La sauvegarde chiffrée de la base (supabase/outils/sauvegarde.mjs), pour ce qui se teste sans base. Le parcours
// entier, pannes comprises, est dans supabase/outils/sauvegarde/essai.mjs, lancé par la CI « Base de données ».
import {execFileSync, spawnSync} from 'node:child_process';
import {mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {expect, test} from '@playwright/test';
import {PROJETS} from '../../src/sync/supabase/projets.js';
import {chiffrer, dateDe, dechiffrer} from '../../supabase/outils/sauvegarde/coffre.mjs';
import {
  comparer,
  controlerDossier,
  expliquer,
  GARDE_JOURS,
  lireAdresse,
  nomDuFichier,
  refuserCible,
  refuserDockerDistant,
  tropVieux,
} from '../../supabase/outils/sauvegarde/regles.mjs';

const PHRASE = 'six mots inventés pour ce test';
const CLAIR = Buffer.from('{"tables":{}}\nPGDMP contenu inventé, سورة 🌸');
const DATE = new Date(2027, 0, 3, 15, 4, 5);

test('coffre : le contenu revient, et rien n’est lisible dans le fichier', () => {
  const fichier = chiffrer(CLAIR, PHRASE, DATE);
  expect(dechiffrer(fichier, PHRASE).equals(CLAIR)).toBe(true);
  expect(dateDe(fichier)).toEqual(DATE);
  expect(fichier.includes('PGDMP')).toBe(false);
  expect(chiffrer(CLAIR, PHRASE, DATE).equals(fichier), 'un sel neuf à chaque fois').toBe(false);
});

test('coffre : la même phrase tapée avec des accents décomposés ouvre le fichier', () => {
  expect(dechiffrer(chiffrer(CLAIR, PHRASE.normalize('NFD')), PHRASE).equals(CLAIR)).toBe(true);
});

test('coffre : une mauvaise phrase et un fichier abîmé ont chacun leur message', () => {
  const fichier = chiffrer(CLAIR, PHRASE);
  expect(() => dechiffrer(fichier, `${PHRASE} `)).toThrow('Phrase secrète refusée');
  const change = i => {
    const copie = Buffer.from(fichier);
    copie[i] ^= 1;
    return copie;
  };
  expect(() => dechiffrer(change(0), PHRASE)).toThrow('pas un export');
  expect(() => dechiffrer(change(12), PHRASE)).toThrow('autre version');
  // la date, le sel, l'iv, le sceau de l'en-tête
  for (const i of [15, 25, 40, 60]) expect(() => dechiffrer(change(i), PHRASE)).toThrow('abîmé');
  // le contenu, le sceau final
  for (const i of [81, fichier.length - 1])
    expect(() => dechiffrer(change(i), PHRASE)).toThrow('abîmé ou incomplet');
  expect(() => dechiffrer(fichier.subarray(0, -1), PHRASE)).toThrow('abîmé ou incomplet');
  expect(() => dechiffrer(fichier.subarray(0, 90), PHRASE)).toThrow('incomplet');
  expect(() => dechiffrer(Buffer.alloc(0), PHRASE)).toThrow('pas un export');
});

test('coffre : une phrase trop courte est refusée', () => {
  expect(() => chiffrer(CLAIR, 'trop courte')).toThrow('au moins 20 caractères');
  expect(() => chiffrer(CLAIR, `court${' '.repeat(30)}`)).toThrow('au moins 20 caractères');
});

const ref = new URL(PROJETS.production.url).hostname.split('.')[0];
const pooler = 'aws-0-eu-central-1.pooler.supabase.com';

test('adresse de la base : « Session pooler » ou base locale, rien d’autre', () => {
  const lue = lireAdresse(` postgresql://postgres.${ref}:[YOUR-PASSWORD]@${pooler}:5432/postgres `);
  expect(lue).toMatchObject({hote: pooler, port: '5432', projet: 'production', locale: false});
  expect(lireAdresse(`postgresql://postgres.${'a'.repeat(20)}@${pooler}:5432/postgres`).projet).toBe(
    'inconnu',
  );
  expect(lireAdresse('postgresql://postgres@127.0.0.1:54322/postgres')).toMatchObject({locale: true});
  const refusee = (adresse, message) => expect(() => lireAdresse(adresse), adresse).toThrow(message);
  refusee(`postgresql://postgres.${ref}:secret@${pooler}:5432/postgres`, 'contient un mot de passe');
  refusee(`postgresql://postgres.${ref}@${pooler}:6543/postgres`, 'Transaction pooler');
  refusee(`postgresql://postgres.${ref}@${pooler}.exemple.test:5432/postgres`, 'Session pooler');
  refusee(`postgresql://postgres.${ref}@exemple.test:5432/postgres`, 'Session pooler');
  refusee(`postgresql://postgres@${pooler}:5432/postgres`, 'Session pooler');
  refusee(`postgresql://postgres.${ref}@${pooler}:5432/autre`, '/postgres');
  refusee(PROJETS.production.url, 'postgresql://');
  refusee('n’importe quoi', 'illisible');
});

test('vérification : seulement un fichier, jamais une adresse', () => {
  refuserCible([]);
  refuserCible(['C:\\Users\\Parent\\Sauvegardes-Zahrati\\zahrati-production-2027-01-03-15h04m05.sauvegarde']);
  for (const args of [
    ['postgresql://postgres@127.0.0.1/postgres'],
    [pooler],
    ['exemple.test:5432'],
    ['postgres@exemple.test'],
    ['--db-url'],
    ['a.sauvegarde', 'b.sauvegarde'],
  ])
    expect(() => refuserCible(args), args.join(' ')).toThrow('base jetable');
});

test('Docker : seulement celui de cet ordinateur', () => {
  for (const ici of [
    'npipe:////./pipe/dockerDesktopLinuxEngine',
    'unix:///var/run/docker.sock',
    'tcp://127.0.0.1:2375',
  ])
    refuserDockerDistant(ici);
  for (const loin of [
    'ssh://moi@serveur',
    'tcp://10.0.0.5:2376',
    'npipe:////serveur/pipe/docker',
    '',
    'tcp://127.0.0.1.exemple.test:2375',
  ])
    expect(() => refuserDockerDistant(loin), loin).toThrow('Docker ne tourne pas sur cet ordinateur');
});

test('dossier : ni dans un dépôt Git, même par un raccourci, ni synchronisé sans le dire', () => {
  const racine = mkdtempSync(join(tmpdir(), 'zahrati-dossier-'));
  try {
    const depot = join(racine, 'depot');
    mkdirSync(join(depot, '.git'), {recursive: true});
    mkdirSync(join(depot, 'docs'));
    // une copie de travail (git worktree) a un fichier .git, pas un dossier
    mkdirSync(join(racine, 'copie'));
    writeFileSync(join(racine, 'copie', '.git'), 'gitdir: ailleurs');
    symlinkSync(join(depot, 'docs'), join(racine, 'raccourci'), 'junction');
    for (const d of [
      depot,
      join(depot, 'docs', 'pas', 'encore'),
      join(racine, 'copie'),
      join(racine, 'raccourci'),
    ])
      expect(() => controlerDossier(d, {}), d).toThrow('dépôt Git');
    expect(controlerDossier(join(racine, 'Sauvegardes'), {})).toBeNull();
    expect(controlerDossier(join(racine, 'OneDrive - Famille', 'x'), {})).toBe('OneDrive - Famille');
    expect(controlerDossier(join(racine, 'nuage', 'x'), {OneDrive: join(racine, 'nuage')})).toBe('OneDrive');
    expect(controlerDossier(join(racine, 'nuages'), {OneDrive: join(racine, 'nuage')})).toBeNull();
  } finally {
    rmSync(racine, {recursive: true, force: true});
  }
});

test('durée de garde : signalé à temps pour tenir « sous un mois au plus »', () => {
  const il = (jour, heure) => new Date(2027, 1, jour, heure);
  expect(tropVieux(il(1, 9), il(14, 23))).toBe(false);
  // le même jour de la semaine, deux semaines après, même si l'export est lancé plus tôt dans la journée
  expect(tropVieux(il(1, 21), il(15, 8))).toBe(true);
  // 7 jours pour effacer en ligne, la garde, 7 jours jusqu'à l'export suivant : le mois le plus court
  expect(7 + GARDE_JOURS + 7).toBeLessThanOrEqual(28);
});

test('nom du fichier : le projet, la date et l’heure, acceptés par Windows', () => {
  expect(nomDuFichier('production', DATE)).toBe('zahrati-production-2027-01-03-15h04m05.sauvegarde');
});

test('comparaison : une ligne, un contenu ou une table qui manque se voit', () => {
  const t = (n, e) => ({n, e});
  const attendu = {a: t(2, '9'), b: t(1, '5'), c: t(0, '0'), d: t(3, '1')};
  const obtenu = {a: t(2, '9'), b: t(1, '6'), d: t(2, '1'), e: t(1, '1')};
  expect(comparer(attendu, obtenu).map(l => [l.table, l.ok])).toEqual([
    ['a', true],
    ['b', false],
    ['c', false],
    ['d', false],
    ['e', false],
  ]);
});

test('messages de PostgreSQL : une coupure n’est pas prise pour un faux serveur', () => {
  expect(expliquer('FATAL: password authentication failed for user "postgres"')).toContain('Mot de passe');
  expect(expliquer('SSL error: certificate verify failed')).toContain('pas prouvé');
  expect(expliquer('SSL connection has been closed unexpectedly')).toContain('coupée');
  expect(expliquer('autre chose')).toContain('a échoué');
});

test('commande : les mots de passe ne se donnent qu’au clavier', () => {
  const lancer = (...args) =>
    spawnSync(process.execPath, ['supabase/outils/sauvegarde.mjs', ...args], {
      input: 'x\n',
      encoding: 'utf8',
    });
  expect(lancer().status).toBe(1);
  const refuse = lancer('exporter', 'postgresql://postgres:secret@exemple.test/postgres');
  expect(refuse.status).toBe(1);
  expect(refuse.stderr).toContain('donne seulement un dossier');
  expect(refuse.stderr).not.toContain('secret');
  expect(lancer('verifier', pooler).stderr).toContain('base jetable');
  // git ne doit jamais prendre un export, même rangé au mauvais endroit
  const ignore = execFileSync('git', ['check-ignore', '--no-index', 'x.sauvegarde', 'x.sauvegarde.partiel']);
  expect(String(ignore).trim().split('\n')).toHaveLength(2);
});
