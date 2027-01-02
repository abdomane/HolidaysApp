// Deux actions au même moment sur la base : une réponse, un code ou une place ne servent qu'une fois.
// Lancé par la CI (.github/workflows/db.yml). Sur un PC, après `npx supabase db start` :
//   node supabase/tests/simultane.mjs [port, 54322 sinon]
// A agit et garde sa transaction ouverte ; B agit et attend A ; A valide, puis B. L'ordre vient des verrous de la base,
// jamais d'une pause. Données inventées ; la base doit être vide, et elle le redevient à la fin.
import {execFileSync, spawn} from 'node:child_process';

const port = process.argv[2] || '54322';
const conteneur = execFileSync('docker', ['ps', '-q', '--filter', `publish=${port}`], {
  encoding: 'utf8',
}).trim();
if (!/^[0-9a-f]+$/.test(conteneur)) throw new Error(`pas de base locale sur le port ${port}`);

const PSQL = ['exec', '-i', conteneur, 'psql', '-U', 'postgres', '-d', 'postgres', '-X', '-qAt'];
const OK = '00000';
const UNIQUE = '23505';
const REFUS = '23514';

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

const compte = n => `aaaaaaaa-0000-4000-8000-00000000000${n}`;
const [PARENT, AUTRE, TABLETTE, TABLETTE2, INVITE, INVITE2, ADMIN] = [1, 2, 3, 4, 5, 6, 7].map(compte);
const COMPTES = [PARENT, AUTRE, TABLETTE, TABLETTE2, INVITE, INVITE2, ADMIN];
const FAMILLE = 'fa000000-0000-4000-8000-000000000000';
const APPAREIL = 'da000000-0000-4000-8000-000000000001';
const DEMANDES = [1, 2].map(n => `bbbbbbbb-0000-4000-8000-00000000000${n}`);
const CODES = ['1'.repeat(64), '2'.repeat(64)];

const parent = (sql, id = PARENT) => ({role: 'authenticated', id, sql});
const tablette = sql => parent(sql, TABLETTE);
const serveur = sql => ({role: 'service_role', sql});

/* Les quatre commandes partent ensemble ; la connexion les fait dans l'ordre. aal2 : l'administrateur a donné son code. */
function agir(session, {role, id, sql}) {
  session.sql('begin');
  session.sql(`set local role ${role}`);
  session.sql(
    `select set_config('request.jwt.claims', '${JSON.stringify({sub: id, role, aal: 'aal2'})}', true)`,
  );
  return session.sql(sql);
}

let echecs = 0;
const constater = (quoi, obtenu, voulu) => {
  const ok = JSON.stringify(obtenu) === JSON.stringify(voulu);
  if (!ok) echecs++;
  console.log(`${ok ? 'OK   ' : 'ÉCHEC'}  ${quoi}`);
  if (!ok) console.log(`       obtenu : ${JSON.stringify(obtenu)}\n       voulu  : ${JSON.stringify(voulu)}`);
};

/* etatB : ce que la base répond à B. reste : ce qu'on lit ensuite, et ce qu'on doit y trouver. */
async function croiser(quoi, a, b, etatB, ...reste) {
  const ra = await agir(A, a);
  let fini = false;
  const attente = agir(B, b).finally(() => (fini = true));
  let attend = false;
  while (!attend && !fini) attend = (await lire(`select ${pidA} = any (pg_blocking_pids(${pidB}))`)) === 't';
  await A.sql('commit');
  const rb = await attente;
  await B.sql('commit');
  const vus = [];
  for (let i = 0; i < reste.length; i += 2) vus.push(await lire(reste[i]));
  constater(
    quoi,
    [ra.etat, attend ? 'B attend A' : 'B n’attend pas', rb.etat, ...vus],
    [OK, 'B attend A', etatB, ...reste.filter((_, i) => i % 2)],
  );
}

const VIDER = `do $$ begin
  delete from public.familles;
  delete from public.invitations_parents;
  delete from auth.users;
end $$`;

/* Une famille avec son accord, deux parents, une tablette et deux enfants ; un administrateur ; des comptes libres. */
const preparer = () =>
  lire(`do $$ begin
    delete from public.familles;
    delete from public.invitations_parents;
    delete from auth.users;
    insert into auth.users (id, email, email_confirmed_at)
      select c, c || '@example.test', now() from unnest('{${COMPTES}}'::uuid[]) c;
    insert into private.administrateurs (compte_id) values ('${ADMIN}');
    insert into public.familles (id, consentement_version, consentement_le, consentement_par)
      values ('${FAMILLE}', 'essai', now(), '${PARENT}');
    insert into public.parents (famille_id, compte_id, role)
      values ('${FAMILLE}', '${PARENT}', 'proprietaire'), ('${FAMILLE}', '${AUTRE}', 'parent');
    insert into public.appareils (id, famille_id, compte_id, relie_par)
      values ('${APPAREIL}', '${FAMILLE}', '${TABLETTE}', '${PARENT}');
    insert into public.appareil_enfants (appareil_id, famille_id, enfant_gid)
      values ('${APPAREIL}', '${FAMILLE}', 'enfantA1'), ('${APPAREIL}', '${FAMILLE}', 'enfantA2');
  end $$`);

/* La même écriture que celle de la tablette : une seule copie par enfant, remplacée. */
const COLONNES = ['famille_id', 'enfant_gid', 'contenu', 'version_format', 'appareil_id'];
const envoyer = numero => `insert into public.copies (${COLONNES})
  values ('${FAMILLE}', 'enfantA1', '{"numero": ${numero}}', 3, '${APPAREIL}')
  on conflict (famille_id, enfant_gid) do update set ${COLONNES.map(c => `${c} = excluded.${c}`)}`;
const COPIES = `select count(*) || ' copie, numéro ' || coalesce(max(contenu ->> 'numero'), '-') from public.copies`;
const ACTIVES = 'select count(*) from public.appareils where retire_le is null';

const repondre = (n, decision) => `insert into public.demandes
  (id, famille_id, enfant_gid, type, decision, cible_id)
  values ('${DEMANDES[n]}', '${FAMILLE}', 'enfantA1', 'habitude', '${decision}', 'habit1')`;
const classer = statut => `update public.demandes set statut = '${statut}' where id = '${DEMANDES[0]}'`;
const REPONSES = `select string_agg(decision || ' ' || statut, ', ') from public.demandes`;

const codeTablette = (code, servi) => `insert into public.invitations
  (famille_id, empreinte_code, cree_par, utilisee_le) values ('${FAMILLE}', '${code}', '${PARENT}', ${servi})`;
const relier = (code, id) =>
  serveur(`select public.relier_appareil('${code}', '${id}', null, array['enfantA1'])`);
const codesFamille =
  servi => `insert into public.invitations_parents (genre, empreinte_code, cree_par, utilisee_le)
  select 'nouvelle', code, '${ADMIN}', ${servi} from unnest('{${CODES}}'::text[]) code`;
const accueillir = (code, id) =>
  serveur(`select public.rattacher_invite('nouvelle',
    (select i.id from public.invitations_parents i where i.empreinte_code = '${code}'), '${id}')`);
const FAMILLES = 'select count(*) from public.familles';
const neufFamilles = 'insert into public.familles (id) select gen_random_uuid() from generate_series(1, 8)';

let pidA, pidB;
async function essais() {
  for (const s of [A, B]) await s.sql(`set statement_timeout = '20s'`);
  pidA = (await A.sql('select pg_backend_pid()')).texte;
  pidB = (await B.sql('select pg_backend_pid()')).texte;

  await preparer();
  await lire(envoyer(1));
  await croiser(
    'deux parents répondent à la même demande : une seule réponse',
    parent(repondre(0, 'accepter')),
    parent(repondre(1, 'refuser'), AUTRE),
    UNIQUE,
    REPONSES,
    'accepter en_attente',
  );
  await croiser(
    'la tablette applique, le parent annule : la réponse reste appliquée',
    tablette(classer('appliquee')),
    parent(classer('annulee')),
    REFUS,
    REPONSES,
    'accepter appliquee',
  );
  await lire('delete from public.demandes');
  await agir(A, parent(repondre(0, 'accepter')));
  await A.sql('commit');
  await croiser(
    'le parent annule, la tablette applique : la réponse reste annulée',
    parent(classer('annulee')),
    tablette(classer('appliquee')),
    REFUS,
    REPONSES,
    'accepter annulee',
  );

  await croiser(
    'deux envois de la même copie : une seule copie, la dernière',
    tablette(envoyer(2)),
    tablette(envoyer(3)),
    OK,
    COPIES,
    '1 copie, numéro 3',
  );
  await croiser(
    'effacer un enfant pendant l’envoi de sa copie : elle est effacée',
    tablette(envoyer(4)),
    parent(`select public.effacer_enfant('enfantA1')`),
    OK,
    COPIES,
    '0 copie, numéro -',
  );
  await preparer();
  await lire(envoyer(1));
  await croiser(
    'retirer l’accord pendant un envoi : la tablette est retirée',
    tablette(envoyer(2)),
    parent('select public.demander_retrait()'),
    OK,
    ACTIVES,
    '0',
  );
  const apres = await agir(A, tablette(envoyer(3)));
  await A.sql('rollback');
  constater('… et son envoi suivant est refusé', apres.etat, '42501');

  await preparer();
  await lire(codeTablette(CODES[0], 'null'));
  const consommer = serveur(`select public.consommer_invitation('${CODES[0]}')`);
  await croiser(
    'le même code de tablette deux fois : il sert une fois',
    consommer,
    consommer,
    OK,
    'select count(*) from public.invitations where utilisee_le is not null',
    '1',
  );
  await lire('delete from public.appareils');
  await lire(codeTablette(CODES[1], 'now()'));
  await croiser(
    'deux tablettes se relient au même enfant : la dernière le garde',
    relier(CODES[0], TABLETTE),
    relier(CODES[1], TABLETTE2),
    OK,
    `select string_agg(a.compte_id::text, ', ') from public.appareil_enfants e
      join public.appareils a on a.id = e.appareil_id where e.enfant_gid = 'enfantA1'`,
    TABLETTE2,
  );

  await preparer();
  await lire(codesFamille('null'));
  const reserver = serveur(`select public.reserver_invitation('${CODES[0]}')`);
  await croiser(
    'le même code d’invitation deux fois : il sert une fois',
    reserver,
    reserver,
    OK,
    'select count(*) from public.invitations_parents where utilisee_le is not null',
    '1',
  );
  await preparer();
  await lire(codesFamille('now()'));
  await croiser(
    'deux invitations pour la même personne : une seule famille',
    accueillir(CODES[0], INVITE),
    accueillir(CODES[1], INVITE),
    UNIQUE,
    FAMILLES,
    '2',
    `select count(*) from public.parents where compte_id = '${INVITE}'`,
    '1',
  );
  await preparer();
  await lire(codesFamille('now()'));
  await lire(neufFamilles);
  await croiser(
    'la dixième place demandée deux fois : dix familles, pas onze',
    accueillir(CODES[0], INVITE),
    accueillir(CODES[1], INVITE2),
    REFUS,
    FAMILLES,
    '10',
  );
  await preparer();
  await lire(neufFamilles);
  const inviter = parent(`select public.creer_invitation_parent('nouvelle')`, ADMIN);
  await croiser(
    'deux invitations pour la dernière place : une seule est créée',
    inviter,
    inviter,
    REFUS,
    'select count(*) from public.invitations_parents',
    '1',
  );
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
