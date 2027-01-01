// ESSAI de bout en bout de la sauvegarde, pannes comprises, sur une base LOCALE et des données inventées.
// Lancé par la CI (.github/workflows/db.yml). Sur un PC, après `npx supabase db start` :
//   node supabase/outils/sauvegarde/essai.mjs [port, 54322 sinon]
// La base locale doit être vide : l'essai y écrit ses données inventées. Il refuse une base qui a d'autres comptes.
import {execFileSync, spawn} from 'node:child_process';
import {mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {
  BASE_JETABLE,
  effacerBaseJetable,
  exporter,
  inventaireJetable,
  ouvrirExport,
  preparerDocker,
  restaurer,
  sqlJetable,
} from './base.mjs';
import {Refus} from './coffre.mjs';
import {comparer, lireAdresse} from './regles.mjs';

const [port = '54322', enfant] = process.argv.slice(2);
const source = lireAdresse(`postgresql://postgres@127.0.0.1:${port}/postgres`);
const phrase = 'phrase inventée pour cet essai seulement';
const exporterVers = dossier => exporter({source, motDePasse: 'postgres', phrase, dossier});

// relancé par lui-même, pour être tué en plein export
if (enfant) {
  await exporterVers(enfant);
  process.exit(0);
}

let echecs = 0;
const constater = (ok, quoi, detail = '') => {
  if (!ok) echecs++;
  console.log(`${ok ? 'OK   ' : 'ÉCHEC'}  ${quoi}${ok || !detail ? '' : `\n       ${detail}`}`);
};
const refus = async f => {
  try {
    await f();
    return '';
  } catch (e) {
    if (!(e instanceof Refus)) throw e;
    return e.message;
  }
};
const attendre = async (condition, quoi) => {
  for (let i = 0; i < 100; i++) {
    if (await condition()) return;
    await new Promise(ok => setTimeout(ok, 200));
  }
  throw new Error(`trop long : ${quoi}`);
};

preparerDocker();
const conteneur = execFileSync('docker', ['ps', '-q', '--filter', `publish=${port}`], {
  encoding: 'utf8',
}).trim();
if (!/^[0-9a-f]+$/.test(conteneur)) throw new Error(`pas de base locale sur le port ${port}`);
const psql = ['exec', '-i', conteneur, 'psql', '-U', 'supabase_admin', '-d', 'postgres', '-X', '-qAt'];
const sql = input =>
  execFileSync('docker', [...psql, '-v', 'ON_ERROR_STOP=1'], {input, encoding: 'utf8'}).trim();

const autres = `select count(*) from auth.users where email is null or email not like '%@example.test'`;
if (sql(autres) !== '0') throw new Error('cette base a de vrais comptes : essai refusé');
if (sql('select count(*) from auth.users') === '0')
  sql(readFileSync(new URL('./donnees-inventees.sql', import.meta.url), 'utf8'));

// l'effacement quotidien est activé dans la base exportée : le cas le plus dangereux pour une base restaurée
sql(`select private.regler_effacement('actif')`);

const dossier = mkdtempSync(join(tmpdir(), 'zahrati-essai-'));
const exportsEnCours = () =>
  execFileSync('docker', ['ps', '-aq', '--filter', 'name=zahrati-export-'], {encoding: 'utf8'}).trim();
// pg_dump attend la table verrouillée : l'export est forcément en cours quand on le coupe. Une table partitionnée, car
// l'inventaire (fait juste avant) ne lit pas celles-là et ne se bloque donc pas.
let verrou;
const verrouiller = () => {
  const p = (verrou = spawn('docker', psql, {stdio: ['pipe', 'ignore', 'ignore']}));
  p.stdin.write(`create table public.essai_coupure (i int) partition by range (i);
    begin; lock table public.essai_coupure in access exclusive mode;\n`);
  return () =>
    new Promise(ok => p.on('close', ok) && p.stdin.end('drop table public.essai_coupure; commit;\n'));
};
const BLOQUE = `from pg_stat_activity where application_name = 'pg_dump' and wait_event_type = 'Lock'`;
const bloque = () => sql(`select count(*) ${BLOQUE}`) !== '0';

try {
  // 1. L'export.
  const {fichier, inventaire} = await exporterVers(dossier);
  const octets = readFileSync(fichier);
  constater(inventaire.tables['auth.users'].n === 6, 'l’export contient les comptes');
  constater(inventaire.tables['private.administrateurs'].n === 1, 'l’export contient les administrateurs');
  constater(
    inventaire.horsExport.length === 0,
    'aucune donnée hors de l’export',
    inventaire.horsExport.join(),
  );
  constater(
    !/example\.test|PGDMP|auth\.users/.test(octets.toString('latin1')),
    'rien de lisible dans le fichier',
  );
  const encore = await exporterVers(join(dossier, 'neuf'));
  const pareil = comparer(inventaire.tables, encore.inventaire.tables).every(l => l.ok);
  constater(pareil, 'exporter n’a rien changé dans la base');

  // 2. Les refus à l'ouverture.
  constater(
    /Phrase secrète refusée/.test(await refus(() => ouvrirExport(fichier, `${phrase}.`))),
    'mauvaise phrase',
  );
  const abime = join(dossier, 'abime.sauvegarde');
  const change = Buffer.from(octets);
  change[octets.length >> 1] ^= 1;
  writeFileSync(abime, change);
  constater(/abîmé/.test(await refus(() => ouvrirExport(abime, phrase))), 'un seul bit changé : refusé');
  writeFileSync(abime, octets.subarray(0, -1000));
  constater(/abîmé/.test(await refus(() => ouvrirExport(abime, phrase))), 'fin coupée : refusé');

  // 3. Les coupures en plein export.
  const vide = mkdtempSync(join(dossier, 'coupure-'));
  let liberer = verrouiller();
  const coupe = refus(() => exporterVers(vide));
  await attendre(bloque, 'export bloqué');
  sql(`select pg_terminate_backend(pid) ${BLOQUE}`);
  constater(/Aucun fichier écrit/.test(await coupe), 'connexion coupée : l’export échoue clairement');
  await liberer();
  liberer = verrouiller();
  const victime = spawn(process.execPath, [process.argv[1], port, vide], {stdio: 'ignore'});
  await attendre(bloque, 'export bloqué');
  victime.kill('SIGKILL');
  await liberer();
  await attendre(() => !exportsEnCours(), 'fin du conteneur d’export');
  constater(
    readdirSync(vide).length === 0,
    'coupures : aucun fichier, même incomplet',
    readdirSync(vide).join(),
  );
  const faux = refus(() => exporter({source, motDePasse: 'faux', phrase, dossier: vide}));
  constater(/Mot de passe de la base refusé/.test(await faux), 'mauvais mot de passe de la base');

  // 4. La restauration et la comparaison.
  const contenu = ouvrirExport(fichier, phrase);
  const lignes = comparer(contenu.inventaire.tables, (await restaurer(contenu)).tables);
  const rates = lignes.filter(l => !l.ok).map(l => l.table);
  constater(rates.length === 0, `restauration : ${lignes.length} tables identiques`, rates.join());
  const passe = `select bool_and(encrypted_password = extensions.crypt('mot-de-passe-invente-' ||
    split_part(email, '@', 1), encrypted_password)) from auth.users`;
  constater((await sqlJetable(passe)) === 't', 'les mots de passe des comptes restent valables');
  const vu = `set request.jwt.claims = '{"sub":"aaaaaaaa-0000-0000-0000-0000000000a1"}'; set role authenticated;
    select count(*) from public.copies`;
  constater(
    (await sqlJetable(vu)) === '2',
    'les règles d’accès sont revenues : un parent ne voit que ses enfants',
  );
  const taches = `select (select count(*) from pg_extension where extname = 'pg_cron'), (select count(*) from cron.job),
    private.mode_effacement(), (select count(*) from private.familles_a_effacer())`;
  constater(
    (await sqlJetable(taches)) === '1|0|arret|1',
    'base restaurée : aucune tâche planifiée, la famille à effacer y est toujours',
    await sqlJetable(taches),
  );
  const reseau = ['inspect', '-f', '{{.HostConfig.NetworkMode}} {{len .Mounts}}', BASE_JETABLE];
  constater(
    /^none 0\n/.test(execFileSync('docker', reseau, {encoding: 'utf8'})),
    'base jetable : ni réseau ni disque',
  );

  // 5. La comparaison voit une ligne manquante et une valeur changée.
  await sqlJetable(`set session_replication_role = replica; delete from public.defis where id = 'defi1';
    update public.decors set nom_fr = 'Autre'`);
  const vus = comparer(contenu.inventaire.tables, (await inventaireJetable()).tables).filter(l => !l.ok);
  constater(
    vus.map(l => l.table).join() === 'public.decors,public.defis',
    'une perte et un changement sont vus',
  );
  constater(effacerBaseJetable() && !effacerBaseJetable(), 'la base jetable s’efface');
} finally {
  verrou?.kill();
  sql(`drop table if exists public.essai_coupure; select private.regler_effacement('blanc')`);
  effacerBaseJetable();
  rmSync(dossier, {recursive: true, force: true});
}
console.log(echecs ? `\n${echecs} échec(s)` : '\nTout est bon.');
process.exit(echecs ? 1 : 0);
