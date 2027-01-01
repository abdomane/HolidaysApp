// L'export d'une base Supabase et sa restauration dans une base jetable, avec les outils PostgreSQL de Docker.
// Rien n'est écrit en clair sur le disque : l'export passe par la mémoire, la base jetable aussi (tmpfs), et Docker ne
// garde aucun journal (--log-driver none : sinon il recopierait l'export, en clair, dans ses fichiers).
import {execFileSync, spawn, spawnSync} from 'node:child_process';
import {
  closeSync,
  existsSync,
  fsyncSync,
  mkdirSync,
  openSync,
  readFileSync,
  renameSync,
  rmSync,
  writeSync,
} from 'node:fs';
import {join} from 'node:path';
import {chiffrer, controlerPhrase, dateDe, dechiffrer, Refus} from './coffre.mjs';
import {controlerDossier, expliquer, nomDuFichier, refuserDockerDistant} from './regles.mjs';

// L'image de la base locale Supabase (npx supabase db start), de la même version majeure que la production : 17.
const IMAGE = 'public.ecr.aws/supabase/postgres:17.12.0.009';
export const BASE_JETABLE = 'zahrati-verification';
const SCHEMAS = ['auth', 'public', 'private', 'storage', 'supabase_migrations'];

// Tenu par Supabase et sans donnée de l'application : ne rien en dire. Le reste est signalé s'il contient une ligne.
// « cron » (les tâches planifiées) n'est pas exporté, exprès : une base restaurée ne doit rien effacer toute seule. La
// migration 16 recrée la tâche, qui compte sans effacer.
const SANS_INTERET = ['cron', '_realtime', 'realtime', 'extensions', 'information_schema'];

/* Ce que contient la base : lignes et empreinte par table. Ne fait que lire ; « row_security off » fait échouer la
   lecture plutôt que de cacher des lignes. */
const liste = noms => noms.map(n => `'${n}'`).join(', ');
const lire = (expression, format) =>
  `(xpath('/row/v/text()', query_to_xml(format(${expression}, ${format}), false, true, '')))[1]::text`;
const INVENTAIRE = `
set local timezone = 'UTC'; set local datestyle = 'ISO, YMD'; set local intervalstyle = 'postgres';
set local extra_float_digits = 1; set local bytea_output = 'hex'; set local row_security = off;
set local statement_timeout = 0; set local search_path = '';
with tables as (
  select n.nspname as s, c.relname as t, n.nspname in (${liste(SCHEMAS)}) as exportee
  from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid = c.relnamespace
  where c.relkind = 'r' and n.nspname !~ '^pg_' and n.nspname not in (${liste(SANS_INTERET)})
    and n.nspname || '.' || c.relname <> 'supabase_functions.migrations'
)
select pg_catalog.jsonb_build_object(
  'version', pg_catalog.current_setting('server_version'),
  'roles', (select pg_catalog.jsonb_agg(rolname) from pg_catalog.pg_roles where rolname !~ '^pg_'),
  'extensions', (select pg_catalog.jsonb_object_agg(e.extname, n.nspname) from pg_catalog.pg_extension e
    join pg_catalog.pg_namespace n on n.oid = e.extnamespace),
  'tables', (select pg_catalog.jsonb_object_agg(s || '.' || t, pg_catalog.jsonb_build_object(
    'n', ${lire("'select count(*) as v from %I.%I'", 's, t')}::int,
    'e', ${lire("'select coalesce(sum(hashtextextended((ligne.*)::text, 0)), 0) as v from %I.%I as ligne'", 's, t')}
    )) from tables where exportee),
  'horsExport', (select coalesce(pg_catalog.jsonb_agg(s || '.' || t), '[]') from tables
    where not exportee and case when pg_catalog.has_table_privilege(pg_catalog.format('%I.%I', s, t), 'select')
      then ${lire("'select exists (select from %I.%I) as v'", 's, t')} = 'true' else true end)
);`;

const LECTURE_SEULE = 'begin isolation level repeatable read read only;';

/* Dans le conteneur. Le mot de passe arrive par l'entrée standard, jamais par la commande. La transaction reste
   ouverte pendant pg_dump, qui lit le même instantané : l'inventaire et l'export décrivent la même seconde. */
const EXPORT = `set -euo pipefail
IFS= read -r PGPASSWORD
export PGPASSWORD
cat > /tmp/certificats.pem
psql -X -qAt -v ON_ERROR_STOP=1 <<'FIN_SQL'
${LECTURE_SEULE}
${INVENTAIRE}
select pg_catalog.pg_export_snapshot() as cliche \\gset
\\setenv CLICHE :cliche
\\! pg_dump -Fc --snapshot="$CLICHE" ${SCHEMAS.map(s => `-n ${s}`).join(' ')} </dev/null && touch /tmp/fini
FIN_SQL
[ -e /tmp/fini ]`;

/* Lance docker ; rend la sortie, ou lève l'erreur avec ce que docker a dit. */
function docker(args, entree = '') {
  return new Promise((ok, non) => {
    const p = spawn('docker', args, {stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true});
    const sortie = [];
    let erreurs = '';
    p.stdout.on('data', d => sortie.push(d));
    p.stderr.on('data', d => (erreurs = (erreurs + d).slice(-4000)));
    p.stdin.on('error', () => {}); // le conteneur s'est arrêté avant d'avoir tout lu : le code de sortie le dira
    p.on('error', non);
    p.on('close', code => {
      if (code === 0) return ok(Buffer.concat(sortie));
      non(Object.assign(new Error(erreurs.trim() || `docker s’est arrêté (code ${code})`), {docker: true}));
    });
    p.stdin.end(entree);
  });
}

export function preparerDocker() {
  const essai = spawnSync('docker', ['info'], {stdio: 'ignore', windowsHide: true});
  if (essai.error) throw new Refus('Docker Desktop n’est pas installé, ou ce terminal ne le trouve pas.');
  if (essai.status !== 0)
    throw new Refus(
      'Docker Desktop n’est pas démarré. Ouvre-le, attends une minute, puis relance la commande.',
    );
  const ou = ['context', 'inspect', '--format', '{{.Endpoints.docker.Host}}'];
  refuserDockerDistant(process.env.DOCKER_HOST || execFileSync('docker', ou, {encoding: 'utf8'}).trim());
  if (spawnSync('docker', ['image', 'inspect', IMAGE], {stdio: 'ignore'}).status === 0) return;
  console.log('Première fois : je télécharge les outils de base de données (environ 1 Go).');
  if (spawnSync('docker', ['pull', IMAGE], {stdio: 'inherit'}).status !== 0)
    throw new Refus('Le téléchargement a échoué. Vérifie la connexion, puis relance la commande.');
}

// Ce qui tourne en ce moment, pour tout arrêter avec Ctrl+C.
const enCours = new Set();
export function toutArreter() {
  for (const nom of enCours) spawnSync('docker', ['rm', '-f', '-v', nom], {stdio: 'ignore'});
  enCours.clear();
}

/* Lit toute la base, sans rien y changer. Rend l'inventaire et l'export, en mémoire. */
async function lireBase(source, motDePasse) {
  if (/[\r\n]/.test(motDePasse)) throw new Refus('Le mot de passe contient un retour à la ligne.');
  const nom = `zahrati-export-${process.pid}`;
  const reglages = {
    PGHOST: source.locale ? 'host.docker.internal' : source.hote,
    PGPORT: source.port,
    PGUSER: source.utilisateur,
    PGDATABASE: 'postgres',
    PGSSLMODE: source.locale ? 'disable' : 'verify-full',
    PGSSLROOTCERT: '/tmp/certificats.pem',
    PGCONNECT_TIMEOUT: '20',
  };
  const certificats = readFileSync(new URL('./certificats-supabase.pem', import.meta.url), 'utf8');
  enCours.add(nom);
  let sortie;
  try {
    sortie = await docker(
      [
        ...['run', '--rm', '-i', '--name', nom, '--log-driver', 'none', '--read-only', '--tmpfs', '/tmp'],
        ...(source.locale ? ['--add-host', 'host.docker.internal:host-gateway'] : []),
        ...Object.entries(reglages).flatMap(([k, v]) => ['-e', `${k}=${v}`]),
        ...['--entrypoint', 'bash', IMAGE, '-c', EXPORT],
      ],
      `${motDePasse}\n${certificats}`,
    );
  } catch (e) {
    if (!e.docker) throw e;
    throw new Refus(`${expliquer(e.message)} Aucun fichier écrit.\n\n${e.message}`, {cause: e});
  } finally {
    enCours.delete(nom);
  }
  const {inventaire, archive} = separer(sortie);
  return {inventaire, archive, sortie};
}

/* L'inventaire (une ligne de JSON), puis l'archive de pg_dump. */
function separer(contenu) {
  const fin = contenu.indexOf(0x0a);
  const archive = contenu.subarray(fin + 1);
  if (fin < 2 || archive.subarray(0, 5).toString('latin1') !== 'PGDMP')
    throw new Refus('L’export reçu est incomplet.');
  return {inventaire: JSON.parse(contenu.subarray(0, fin).toString('utf8')), archive};
}

/* Exporte, chiffre, écrit, relit. Le fichier ne prend son vrai nom qu'à la fin. */
export async function exporter({source, motDePasse, phrase, dossier}) {
  controlerPhrase(phrase);
  controlerDossier(dossier);
  const date = new Date();
  const {inventaire, sortie} = await lireBase(source, motDePasse);
  const chiffre = chiffrer(sortie, phrase, date);
  mkdirSync(dossier, {recursive: true});
  const fichier = join(dossier, nomDuFichier(source.projet, date));
  const partiel = `${fichier}.partiel`;
  const f = openSync(partiel, 'wx');
  try {
    try {
      for (let ecrit = 0; ecrit < chiffre.length;) ecrit += writeSync(f, chiffre, ecrit);
      fsyncSync(f);
    } finally {
      closeSync(f);
    }
    if (!dechiffrer(readFileSync(partiel), phrase).equals(sortie)) throw new Error('relecture différente');
    if (existsSync(fichier)) throw new Refus(`Ce fichier existe déjà : ${fichier}. Je ne le remplace pas.`);
    renameSync(partiel, fichier);
  } catch (e) {
    rmSync(partiel, {force: true});
    throw e;
  }
  return {fichier, inventaire, octets: chiffre.length};
}

export function ouvrirExport(fichier, phrase) {
  const octets = readFileSync(fichier);
  return {...separer(dechiffrer(octets, phrase)), date: dateDe(octets)};
}

const sql = (texte, options = []) =>
  docker(
    [
      ...['exec', '-i', BASE_JETABLE, 'psql', '-U', 'supabase_admin', '-d', 'postgres'],
      ...['-X', '-qAt', '-v', 'ON_ERROR_STOP=1', ...options],
    ],
    texte,
  );
const nomSql = nom => `"${nom.replaceAll('"', '""')}"`;

/* Efface la base jetable. Rend faux s'il n'y en avait pas. */
export function effacerBaseJetable() {
  const {stdout} = spawnSync('docker', ['ps', '-aq', '--filter', `name=^${BASE_JETABLE}$`], {
    encoding: 'utf8',
  });
  if (!stdout?.trim()) return false;
  const r = spawnSync('docker', ['rm', '-f', '-v', BASE_JETABLE], {encoding: 'utf8'});
  if (r.status !== 0) throw new Refus(`La base de vérification n’a pas pu être effacée.\n\n${r.stderr}`);
  enCours.delete(BASE_JETABLE);
  return true;
}

/* Laisse la base jetable en place quand l'outil se ferme. Sans cet appel, Ctrl+C l'efface : vraies données. */
export const garderBaseJetable = () => enCours.delete(BASE_JETABLE);

/* Remonte l'export dans une base neuve, sans réseau et en mémoire. Rend l'inventaire de ce qui est revenu. */
export async function restaurer({inventaire, archive}) {
  effacerBaseJetable();
  enCours.add(BASE_JETABLE);
  await docker([
    ...['run', '-d', '--name', BASE_JETABLE, '--network', 'none', '--log-driver', 'none'],
    ...['--tmpfs', '/var/lib/postgresql/data', '-e', 'POSTGRES_PASSWORD=sans-reseau', IMAGE],
  ]);
  // par TCP : le serveur provisoire de la première installation n'écoute pas là
  const prete = ['exec', BASE_JETABLE, 'pg_isready', '-q', '-h', '127.0.0.1', '-U', 'postgres'];
  for (let i = 0; spawnSync('docker', prete, {stdio: 'ignore'}).status !== 0; i++) {
    if (i === 90)
      throw new Refus('La base de vérification ne démarre pas. Redémarre Docker Desktop et recommence.');
    await new Promise(ok => setTimeout(ok, 1000));
  }
  // La base neuve contient déjà une version vide de ces schémas : l'export apporte la sienne, complète.
  const roles = inventaire.roles.map(
    r => `do $$ begin create role ${nomSql(r)}; exception when duplicate_object then null; end $$;`,
  );
  // une extension que l'image n'a pas n'arrête rien ici : si l'export en a besoin, c'est pg_restore qui le dira
  const extensions = Object.entries(inventaire.extensions).map(
    ([nom, schema]) =>
      `do $$ begin create extension if not exists ${nomSql(nom)} with schema ${nomSql(schema)} cascade; ` +
      `exception when others then null; end $$;`,
  );
  await sql(
    [
      'set client_min_messages = warning;',
      `drop schema if exists ${SCHEMAS.join(', ')} cascade;`,
      ...roles,
      ...extensions,
    ].join('\n'),
  );
  await docker(
    [
      ...['exec', '-i', BASE_JETABLE, 'pg_restore', '-U', 'supabase_admin', '-d', 'postgres'],
      ...['--exit-on-error', '--single-transaction'],
    ],
    archive,
  );
  return inventaireJetable();
}

export const inventaireJetable = async () =>
  JSON.parse((await sql(`${LECTURE_SEULE}\n${INVENTAIRE}`)).toString('utf8'));

/* Pour l'essai automatique seulement : une commande SQL dans la base jetable. */
export const sqlJetable = async texte => (await sql(texte)).toString('utf8').trim();
