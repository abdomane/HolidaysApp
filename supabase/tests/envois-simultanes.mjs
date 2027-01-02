// Un envoi de la tablette et une décision du parent au même moment : la décision tient, dans les deux ordres.
// Lancé par la CI (.github/workflows/db.yml). Sur un PC, après `npx supabase db start` :
//   node supabase/tests/envois-simultanes.mjs [port, 54322 sinon]
// A agit et garde sa transaction ouverte ; B agit et attend A ; A valide, puis B. Données inventées ; la base doit être
// vide, et elle le redevient à la fin.
import {execFileSync, spawn} from 'node:child_process';

const port = process.argv[2] || '54322';
const conteneur = execFileSync('docker', ['ps', '-q', '--filter', `publish=${port}`], {
  encoding: 'utf8',
}).trim();
if (!/^[0-9a-f]+$/.test(conteneur)) throw new Error(`pas de base locale sur le port ${port}`);
const PSQL = ['exec', '-i', conteneur, 'psql', '-U', 'postgres', '-d', 'postgres', '-X', '-qAt'];
const OK = '00000';
const INTERDIT = '42501';
const REFUS = '22023';

/* Une connexion. sql() rend {texte, etat, message} : etat est le code de PostgreSQL, 00000 si tout va bien. */
function connexion() {
  const psql = spawn('docker', PSQL, {stdio: ['pipe', 'pipe', 'ignore']});
  const attentes = new Map();
  let recu = '';
  let numero = 0;
  psql.stdout.setEncoding('utf8').on('data', morceau => {
    recu += morceau;
    let fin;
    while ((fin = recu.match(/^#(\d+) (\S+) ?(.*)\n/m))) {
      const [ligne, n, etat, message] = fin;
      attentes.get(Number(n))({texte: recu.slice(0, fin.index).trim(), etat, message});
      recu = recu.slice(fin.index + ligne.length);
    }
  });
  const sql = requete =>
    new Promise(ok => {
      attentes.set(++numero, ok);
      psql.stdin.write(`${requete}\n;\n\\echo #${numero} :SQLSTATE :LAST_ERROR_MESSAGE\n`);
    });
  return {sql, fermer: () => psql.stdin.end()};
}
const [A, B, temoin] = [connexion(), connexion(), connexion()];
const lire = async requete => {
  const r = await temoin.sql(requete);
  if (r.etat !== OK) throw new Error(`${r.message}\n${requete}`);
  return r.texte;
};
const trop = setTimeout(() => {
  console.error('ÉCHEC  trop long');
  process.exit(1);
}, 120_000);

const [PARENT, TABLETTE, TABLETTE2] = [1, 2, 3].map(n => `aaaaaaaa-0000-4000-8000-00000000000${n}`);
const FAMILLE = 'fa000000-0000-4000-8000-000000000000';
const APPAREIL = 'da000000-0000-4000-8000-000000000001';
const CODE = '1'.repeat(64);

const qui = (role, id) => sql => ({role, id, sql});
const parent = qui('authenticated', PARENT);
const tablette = qui('authenticated', TABLETTE);
const tablette2 = qui('authenticated', TABLETTE2);
const serveur = qui('service_role');
const nuit = qui('postgres')(`select lignes from private.effacer_type('familles', false)`);

function agir(session, {role, id, sql}) {
  session.sql('begin');
  session.sql(`set local role ${role}`);
  session.sql(`select set_config('request.jwt.claims', '${JSON.stringify({sub: id, role})}', true)`);
  return session.sql(sql);
}

/* Ce qui est en ligne : les copies, les enfants des défis, les éléments de liste, les réponses, les tablettes actives. */
const EN_LIGNE = `select concat_ws(' | ',
  (select string_agg(enfant_gid || ' ' || (contenu ->> 'n'), ', ' order by enfant_gid) from public.copies),
  'défis ' || (select count(*) from public.participants),
  'listes ' || (select count(*) from public.reglages),
  'réponses ' || (select count(*) from public.demandes),
  'tablettes ' || (select count(*) from public.appareils where retire_le is null))`;

let echecs = 0;
const constater = (quoi, obtenu, voulu) => {
  const ok = JSON.stringify(obtenu) === JSON.stringify(voulu);
  if (!ok) echecs++;
  console.log(`${ok ? 'OK   ' : 'ÉCHEC'}  ${quoi}`);
  if (!ok) console.log(`       obtenu : ${JSON.stringify(obtenu)}\n       voulu  : ${JSON.stringify(voulu)}`);
};
/* etatB : ce que la base répond à B ; reste : ce qui est en ligne à la fin. */
async function croiser(quoi, a, b, etatB, reste) {
  const ra = await agir(A, a);
  let fini = false;
  const attente = agir(B, b).finally(() => (fini = true));
  let attend = false;
  while (!attend && !fini) attend = (await lire(`select ${pidA} = any (pg_blocking_pids(${pidB}))`)) === 't';
  await A.sql('commit');
  const rb = await attente;
  await B.sql('commit');
  constater(
    quoi,
    [ra.etat, attend ? 'B attend A' : 'B n’attend pas', rb.etat, await lire(EN_LIGNE)],
    [OK, 'B attend A', etatB, reste],
  );
}

const VIDER = `do $$ begin delete from public.familles; delete from auth.users; end $$`;
/* Une famille et son accord, un parent, une tablette et ses enfants. copie : l'enfant A1 est déjà en ligne. */
const preparer = ({enfants = ['enfantA1', 'enfantA2'], copie = true} = {}) =>
  lire(`do $$ begin
    delete from public.familles;
    delete from auth.users;
    insert into auth.users (id, email, email_confirmed_at)
      select c, c || '@example.test', now() from unnest('{${[PARENT, TABLETTE, TABLETTE2]}}'::uuid[]) c;
    insert into public.familles (id, consentement_version, consentement_le, consentement_par)
      values ('${FAMILLE}', 'essai', now(), '${PARENT}');
    insert into public.parents (famille_id, compte_id, role) values ('${FAMILLE}', '${PARENT}', 'proprietaire');
    insert into public.appareils (id, famille_id, compte_id, relie_par)
      values ('${APPAREIL}', '${FAMILLE}', '${TABLETTE}', '${PARENT}');
    insert into public.appareil_enfants (appareil_id, famille_id, enfant_gid)
      select '${APPAREIL}', '${FAMILLE}', gid from unnest('{${enfants}}'::text[]) gid;
    insert into public.invitations (famille_id, empreinte_code, cree_par, utilisee_le)
      values ('${FAMILLE}', '${CODE}', '${PARENT}', now());
    ${copie ? `${envoyer(1)};` : ''}
  end $$`);

const COLONNES = ['famille_id', 'enfant_gid', 'contenu', 'version_format', 'appareil_id'];
const envoyer = n => `insert into public.copies (${COLONNES})
  values ('${FAMILLE}', 'enfantA1', '{"n": ${n}}', 3, '${APPAREIL}')
  on conflict (famille_id, enfant_gid) do update set ${COLONNES.map(c => `${c} = excluded.${c}`)}`;
const ECHANGER = `select public.echanger_famille('{"enfants": {"enfantA1": {"p": {"n": "Essai"}, "j": {}}}}')`;
const LISTE = `insert into public.reglages (famille_id, enfant_gid, genre, local_id, contenu)
  values ('${FAMILLE}', 'enfantA1', 'recompense', 'r1', '{"t": "Parc", "c": 5}')`;
const REPONSE = `insert into public.demandes (id, famille_id, enfant_gid, type, decision, cible_id)
  values ('bbbbbbbb-0000-4000-8000-000000000001', '${FAMILLE}', 'enfantA1', 'habitude', 'accepter', 'habit1')`;
const EFFACER = `select public.effacer_enfant('enfantA1')`;
const RETIRER = 'select public.demander_retrait()';
const RELIER = `select public.relier_appareil('${CODE}', '${TABLETTE2}', null, array['enfantA2'])`;
const rien = tablettes => `défis 0 | listes 0 | réponses 0 | tablettes ${tablettes}`;

let pidA, pidB;
async function essais() {
  for (const s of [A, B]) await s.sql(`set statement_timeout = '20s'`);
  pidA = (await A.sql('select pg_backend_pid()')).texte;
  pidB = (await B.sql('select pg_backend_pid()')).texte;

  for (const [cas, enfants, tablettes] of [
    ['un des deux enfants', ['enfantA1', 'enfantA2'], 1],
    ['le seul enfant', ['enfantA1'], 0],
  ]) {
    await preparer({enfants});
    await croiser(
      `effacer ${cas}, puis un envoi`,
      parent(EFFACER),
      tablette(envoyer(2)),
      INTERDIT,
      rien(tablettes),
    );
    await preparer({enfants});
    await croiser(
      `un envoi, puis effacer ${cas}`,
      tablette(envoyer(2)),
      parent(EFFACER),
      OK,
      rien(tablettes),
    );
    await preparer({enfants, copie: false});
    await croiser(
      `le premier envoi, puis effacer ${cas}`,
      tablette(envoyer(1)),
      parent(EFFACER),
      OK,
      rien(tablettes),
    );
  }

  await preparer();
  await croiser('effacer, puis l’échange des défis', parent(EFFACER), tablette(ECHANGER), OK, rien(1));
  await preparer({copie: false});
  await croiser('l’échange des défis, puis effacer', tablette(ECHANGER), parent(EFFACER), OK, rien(1));
  await preparer();
  await croiser('effacer, puis un élément de liste', parent(EFFACER), tablette(LISTE), INTERDIT, rien(1));
  await preparer();
  await croiser('un élément de liste, puis effacer', tablette(LISTE), parent(EFFACER), OK, rien(1));
  await preparer();
  await croiser('effacer, puis une réponse du parent', parent(EFFACER), parent(REPONSE), INTERDIT, rien(1));
  await preparer();
  await croiser('une réponse du parent, puis effacer', parent(REPONSE), parent(EFFACER), OK, rien(1));

  const avant = `enfantA1 1 | ${rien(0)}`;
  await preparer();
  await croiser('retirer l’accord, puis un envoi', parent(RETIRER), tablette(envoyer(2)), INTERDIT, avant);
  await preparer();
  await croiser('un envoi, puis retirer l’accord', tablette(envoyer(1)), parent(RETIRER), OK, avant);
  const SEULE = `update public.appareils set retire_le = now() where id = '${APPAREIL}'`;
  await preparer();
  await croiser('retirer la tablette, puis un envoi', parent(SEULE), tablette(envoyer(2)), INTERDIT, avant);
  await preparer();
  await croiser('un envoi, puis retirer la tablette', tablette(envoyer(1)), parent(SEULE), OK, avant);
  await preparer();
  await croiser('retirer l’accord, puis l’échange', parent(RETIRER), tablette(ECHANGER), INTERDIT, avant);
  await preparer();
  await croiser('retirer l’accord, puis relier', parent(RETIRER), serveur(RELIER), REFUS, avant);
  await preparer();
  await croiser('relier, puis retirer l’accord', serveur(RELIER), parent(RETIRER), OK, avant);
  const sienne = `(select id from public.appareils where compte_id = '${TABLETTE2}')`;
  const apres = await agir(
    A,
    tablette2(envoyer(3).replace('enfantA1', 'enfantA2').replace(`'${APPAREIL}'`, sienne)),
  );
  await A.sql('rollback');
  constater('… et la tablette qui vient d’être reliée n’envoie rien', apres.etat, INTERDIT);
  await preparer();
  await croiser(
    'relier sur une autre tablette, puis un envoi de la première',
    serveur(RELIER.replace('enfantA2', 'enfantA1')),
    tablette(envoyer(2)),
    INTERDIT,
    `enfantA1 1 | ${rien(2)}`,
  );

  await preparer();
  await lire(`update public.familles set retrait_demande_le = now() - interval '8 days'`);
  await croiser('l’effacement de la nuit, puis un envoi', nuit, tablette(envoyer(2)), INTERDIT, rien(0));
  await preparer();
  await croiser(
    'supprimer la famille, puis un envoi',
    parent('select public.supprimer_mon_compte()'),
    tablette(envoyer(2)),
    INTERDIT,
    rien(0),
  );

  await preparer();
  await lire(`insert into public.participants (famille_id, enfant_gid, contenu)
    values ('${FAMILLE}', 'enfantA2', '{"p": {"n": "Essai"}}')`);
  await agir(A, parent(EFFACER.replace('enfantA1', 'enfantA2')));
  await A.sql('commit');
  constater('un enfant sans copie quitte aussi les défis', await lire(EN_LIGNE), `enfantA1 1 | ${rien(1)}`);
}

const deja = await lire('select (select count(*) from auth.users) + (select count(*) from public.familles)');
if (deja !== '0') throw new Error('cette base contient déjà des données : lance l’essai sur une base vide');
try {
  await essais();
} finally {
  await A.sql('rollback');
  await B.sql('rollback');
  await lire(VIDER);
  for (const s of [A, B, temoin]) s.fermer();
  clearTimeout(trop);
}
console.log(echecs ? `${echecs} échec(s)` : 'tout est bon');
process.exitCode = echecs ? 1 : 0;
