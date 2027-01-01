-- L'effacement quotidien (migration 16). Données fabriquées.
-- Cinq familles, toutes remplies de la même façon, A à D dans le même groupe :
--   A active ; B retrait il y a 8 jours ; C retrait il y a 6 jours ; D retrait il y a 8 jours, puis accord redonné ;
--   E active, hors du groupe (elle attend une réponse pour y entrer).
-- Comptes : …1 (parent) et …f (tablette) de chaque famille, puis 11 à 1b, décrits plus bas.
begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

create function pg_temp.c(p_qui text) returns uuid language sql immutable as $$
  select (repeat(left(p_qui, 1), 8) || '-0000-0000-0000-0000000000' || p_qui)::uuid
$$;
create function pg_temp.f(p_l text) returns uuid language sql immutable as $$
  select ('f' || p_l || '000000-0000-0000-0000-000000000000')::uuid
$$;
create function pg_temp.etre(p_qui text) returns void language sql as $$
  select set_config('request.jwt.claims', case when p_qui = '' then ''
    -- le niveau « aal2 » (code vérifié, migration 18) ne donne de droit qu'à l'administrateur, …a1
    else json_build_object('sub', pg_temp.c(p_qui), 'role', 'authenticated', 'aal', 'aal2')::text end, true)
$$;
-- Toutes les tables de « public » qui portent une famille, y compris celles qui n'existent pas encore.
create function pg_temp.tables() returns setof text language sql stable as $$
  select c.table_name::text
  from information_schema.columns c join information_schema.tables t using (table_schema, table_name)
  where c.table_schema = 'public' and c.column_name = 'famille_id' and t.table_type = 'BASE TABLE'
$$;
-- Le contenu d'une famille, table par table : {table: [lignes, empreinte]}.
create function pg_temp.contenu(p_l text) returns jsonb language plpgsql stable as $$
declare
  nom text;
  lu jsonb;
  tout jsonb := '{}';
begin
  for nom in select pg_temp.tables() loop
    execute format('select jsonb_build_array(count(*), md5(string_agg(t::text, ''|'' order by t::text)))
      from public.%I t where famille_id = $1', nom) into lu using pg_temp.f(p_l);
    tout := tout || jsonb_build_object(nom, lu);
  end loop;
  return tout;
end
$$;
create function pg_temp.pleines(p_l text) returns text language sql stable as $$
  select string_agg(key, ',' order by key) from jsonb_each(pg_temp.contenu(p_l)) where (value ->> 0)::int > 0
$$;
-- Le nettoyage ordinaire (réponses et codes) touche aussi les familles actives : le reste doit être identique.
create function pg_temp.coeur(p_l text) returns jsonb language sql stable as $$
  select pg_temp.contenu(p_l) - array['demandes', 'invitations', 'invitations_parents', 'codes_grande_famille']
$$;
create function pg_temp.comptes() returns text language sql stable as $$
  select string_agg(right(id::text, 2), ',' order by id) from auth.users where id::text like '1%'
$$;
-- Le dernier passage : « type état familles/lignes », séparés par des virgules.
create function pg_temp.dernier() returns text language sql stable as $$
  select string_agg(format('%s %s %s/%s', j.type, j.etat, j.familles, j.lignes), ', ' order by j.type)
  from private.effacements j where j.passage_le = (select max(passage_le) from private.effacements)
$$;
-- Ce qu'un vrai passage écrirait : il est fait, lu, puis annulé.
create function pg_temp.pour_voir() returns text language plpgsql as $$
declare
  vu text;
begin
  perform private.effacer_chaque_jour(false);
  vu := pg_temp.dernier();
  raise exception using errcode = 'ZZ001';
exception when sqlstate 'ZZ001' then
  return vu;
end
$$;

-- ——— Les données ———
insert into auth.users (id, email, email_confirmed_at, created_at)
  select pg_temp.c(l || n),
    case n when '1' then l || '1@example.test' else 'tablette-' || l || '@tablettes.invalid' end,
    now() - interval '60 days', now() - interval '60 days'
  from unnest(array['a', 'b', 'c', 'd', 'e']) l, unnest(array['1', 'f']) n;
insert into public.familles (id, consentement_version, consentement_le, consentement_par)
  select pg_temp.f(l), '1', now() - interval '50 days', pg_temp.c(l || '1')
  from unnest(array['a', 'b', 'c', 'd', 'e']) l;
insert into public.parents (famille_id, compte_id, role)
  select id, consentement_par, 'proprietaire' from public.familles;
insert into public.appareils (id, famille_id, compte_id, nom, relie_par)
  select pg_temp.f(l), pg_temp.f(l), pg_temp.c(l || 'f'), 'Salon', pg_temp.c(l || '1')
  from unnest(array['a', 'b', 'c', 'd', 'e']) l;
insert into public.appareil_enfants (appareil_id, famille_id, enfant_gid)
  select id, famille_id, 'enfant' || upper(substr(id::text, 2, 1)) from public.appareils;
insert into public.copies (famille_id, enfant_gid, contenu, version_format, appareil_id)
  select famille_id, enfant_gid, '{"n":"Inventé"}', 4, appareil_id from public.appareil_enfants;
insert into public.reglages (famille_id, enfant_gid, genre, local_id, contenu)
  select famille_id, enfant_gid, 'recompense', 'r1', '{"t":"Parc","c":5}'::jsonb from public.appareil_enfants
  union all select id, 'FAMILLE', 'coef', 'coef', '{"c":1}' from public.familles;
insert into public.participants (famille_id, enfant_gid, contenu)
  select famille_id, enfant_gid, '{"p":{"n":"Inventé"},"j":{}}' from public.appareil_enfants;
insert into public.malus_notes (famille_id, enfant_gid, id, contenu, u)
  select famille_id, enfant_gid, 'malus1', '{"v":2}', 1 from public.appareil_enfants;
insert into public.grandes_familles (id, creee_par, nom)
  values ('90000000-0000-0000-0000-000000000000', pg_temp.f('a'), 'Cousins');
insert into public.grande_famille_membres (famille_id, grande_famille_id, nom, accepte_le)
  select pg_temp.f(l), '90000000-0000-0000-0000-000000000000', 'Famille ' || l, now()
  from unnest(array['a', 'b', 'c', 'd']) l;
insert into public.partages (famille_id, enfant_gid, grande_famille_id)
  select famille_id, 'enfant' || upper(substr(famille_id::text, 2, 1)), grande_famille_id
  from public.grande_famille_membres;
insert into public.defis (id, famille_id, contenu, u, grande_famille_id)
  select 'defi' || l, pg_temp.f(l), '{"k":["enfantA","enfantB"]}', 1,
    case when l <> 'e' then '90000000-0000-0000-0000-000000000000'::uuid end
  from unnest(array['a', 'b', 'c', 'd', 'e']) l;
-- réponses : q2 traitée il y a 29 jours ; q3 à q5, il y a 31 jours ; jamais reçues par la tablette : q1, périmée depuis
-- 31 jours ; q6, depuis 29 jours ; q7, encore valable
insert into public.demandes (id, famille_id, enfant_gid, type, decision, cible_id, cree_par, cree_le, expire_le,
    statut, traitee_le)
  select gen_random_uuid(), a.famille_id, a.enfant_gid, 'habitude', 'accepter', d.cible, pg_temp.c('a1'),
    now() - d.perimee - interval '7 days', now() - d.perimee, d.statut, now() - d.age
  from public.appareil_enfants a, (values ('q1', 'en_attente', null::interval, interval '31 days'),
    ('q2', 'appliquee', '29 days', '33 days'), ('q3', 'appliquee', '31 days', '33 days'),
    ('q4', 'impossible', '31 days', '33 days'), ('q5', 'annulee', '31 days', '33 days'),
    ('q6', 'en_attente', null, '29 days'), ('q7', 'en_attente', null, '-1 days'))
    d (cible, statut, age, perimee);
-- codes de tablette : tout frais, et de deux jours
insert into public.invitations (famille_id, empreinte_code, cree_par, cree_le, expire_le)
  select pg_temp.f(l), encode(sha256(convert_to('t' || l || age, 'UTF8')), 'hex'), pg_temp.c(l || '1'),
    now() - age, now() - age + interval '10 minutes'
  from unnest(array['a', 'b', 'c', 'd', 'e']) l, unnest(array['0 days', '2 days']::interval[]) age;
-- codes de groupe : 1 de 29 jours ; 2 de 31 jours ; 3 de 31 jours, mais E attend encore la réponse de son créateur
insert into public.codes_grande_famille (id, grande_famille_id, famille_id, empreinte_code, cree_par, cree_le,
    expire_le)
  select ('c' || l || '000000-0000-0000-0000-00000000000' || n)::uuid, '90000000-0000-0000-0000-000000000000',
    pg_temp.f(l), encode(sha256(convert_to('g' || l || n, 'UTF8')), 'hex'), pg_temp.c(l || '1'),
    now() - age, now() - age + interval '7 days'
  from unnest(array['a', 'b', 'c', 'd']) l,
    (values (1, interval '29 days'), (2, interval '31 days'), (3, interval '31 days')) v (n, age);
insert into public.grande_famille_membres (famille_id, grande_famille_id, nom, demande_par, code_id)
  values (pg_temp.f('e'), '90000000-0000-0000-0000-000000000000', 'Famille e', pg_temp.c('e1'),
    'ca000000-0000-0000-0000-000000000003');
-- invitations d'un parent, utilisées : 29 et 31 jours
insert into public.invitations_parents (genre, famille_id, empreinte_code, cree_par, cree_le, expire_le, utilisee_le,
    confirmee_le)
  select 'rejoindre', pg_temp.f(l), encode(sha256(convert_to('p' || l || age, 'UTF8')), 'hex'), pg_temp.c(l || '1'),
    now() - age, now() - age + interval '24 hours', now() - age, now() - age
  from unnest(array['a', 'b', 'c', 'd', 'e']) l, unnest(array['29 days', '31 days']::interval[]) age;

-- Les comptes jamais confirmés (11, 12, 18), et ceux qui leur ressemblent.
insert into auth.users (id, email, created_at, invited_at, confirmation_sent_at, email_confirmed_at, last_sign_in_at)
  select pg_temp.c(q), mail, now() - cree, now() - invite, now() - envoye, now() - confirme, now() - vu
  from (values
    ('11', 'seul-8-jours@example.test', interval '8 days', interval '8 days', null::interval, null::interval,
      null::interval),
    ('12', 'seul-6-jours@example.test', '6 days', '6 days', null, null, null),
    ('13', 'lien-renvoye@example.test', '20 days', '2 days', '2 days', null, null),
    ('14', 'confirme@example.test', '20 days', '20 days', null, '19 days', null),
    ('15', 'administrateur@example.test', '20 days', null, null, null, null),
    ('16', 'tablette-seule@tablettes.invalid', '20 days', null, null, null, null),
    ('17', null, '20 days', null, null, null, null),
    ('18', 'famille-neuve@example.test', '8 days', '8 days', null, null, null),
    ('19', 'famille-avec-accord@example.test', '20 days', null, null, null, null),
    ('1a', 'tablette-reliee@example.test', '20 days', null, null, null, null),
    ('1b', 'deja-entre@example.test', '20 days', null, null, null, '19 days')
  ) v (q, mail, cree, invite, envoye, confirme, vu);
insert into private.administrateurs (compte_id) values (pg_temp.c('15')), (pg_temp.c('a1'));
insert into public.familles (id) values ('f8000000-0000-0000-0000-000000000000');
insert into public.familles (id, consentement_version, consentement_le, consentement_par)
  values ('f9000000-0000-0000-0000-000000000000', '1', now() - interval '20 days', pg_temp.c('19'));
insert into public.parents (famille_id, compte_id, role) values
  ('f8000000-0000-0000-0000-000000000000', pg_temp.c('18'), 'proprietaire'),
  ('f9000000-0000-0000-0000-000000000000', pg_temp.c('19'), 'proprietaire');
insert into public.appareils (famille_id, compte_id, relie_par)
  values ('f9000000-0000-0000-0000-000000000000', pg_temp.c('1a'), pg_temp.c('19'));

select is(pg_temp.pleines('b'), (select string_agg(t, ',' order by t) from pg_temp.tables() t),
  'B a des lignes dans TOUTES les tables de famille (table nouvelle : l''ajouter ici et dans donnees_en_ligne)');

select is(private.donnees_en_ligne(pg_temp.f('b')), (select sum((value ->> 0)::int)::bigint
  from jsonb_each(pg_temp.contenu('b') - array['parents', 'invitations_parents'])),
  'et toutes sont dans donnees_en_ligne');

-- Les retraits passent par la vraie fonction, puis leur date recule.
select pg_temp.etre('b1');
select public.demander_retrait();
select pg_temp.etre('c1');
select public.demander_retrait();
select pg_temp.etre('d1');
select public.demander_retrait();
select pg_temp.etre('');
update public.familles set retrait_demande_le = now() - interval '8 days' where id in (pg_temp.f('b'), pg_temp.f('d'));
update public.familles set retrait_demande_le = now() - interval '6 days' where id = pg_temp.f('c');
select pg_temp.etre('d1');
select public.donner_accord('2');
select pg_temp.etre('');

create temp table avant as select l, pg_temp.contenu(l) as tout, pg_temp.coeur(l) as coeur
  from unnest(array['a', 'b', 'c', 'd', 'e']) l;
create function pg_temp.intacte(p_l text) returns boolean language sql stable as $$
  select pg_temp.coeur(p_l) = a.coeur from avant a where a.l = p_l
$$;

-- ——— Les droits ———
create temp table fonctions as
  select p.oid, p.proname, p.prosecdef, p.proconfig from pg_proc p
  where p.pronamespace = 'private'::regnamespace and p.proname in ('donnees_en_ligne', 'familles_a_effacer',
    'comptes_a_effacer', 'effacer_type', 'effacer_chaque_jour', 'mode_effacement', 'regler_effacement',
    'sante_effacement', 'demandes_a_effacer');
select is((select count(*)::int from fonctions where prosecdef and proconfig @> array['search_path=""']), 9,
  'les neuf fonctions sont en security definer, search_path vide');
select is((select string_agg(r || ' ' || proname, ', ')
  from fonctions, unnest(array['anon', 'authenticated', 'service_role']) r
  where has_function_privilege(r, oid, 'execute')), null::text, 'aucun rôle de l''API ne les exécute');
set local role authenticated;
select pg_temp.etre('b1');
select throws_ok('select private.effacer_chaque_jour(false)', '42501', null, 'un parent ne lance pas l''effacement');
select throws_ok('select * from private.effacements', '42501', null, 'ni ne lit le journal');
select throws_ok('select public.suivi_effacement()', '42501', null, 'ni le suivi');
select pg_temp.etre('af');
select throws_ok('select public.suivi_effacement()', '42501', null, 'une tablette non plus');
select pg_temp.etre('a1');
select lives_ok('select public.suivi_effacement()', 'l''administrateur lit le suivi');
select throws_ok('select * from private.effacements', '42501', null, 'mais pas la table en direct');
reset role;
set local role anon;
select throws_ok('select public.suivi_effacement()', '42501', null, 'sans compte, pas de suivi');
select is(public.etat_effacement(), 'alerte', 'sans compte, le veilleur lit un mot ; aucun passage encore : alerte');
reset role;
select pg_temp.etre('');

-- ——— La planification ———
select is(private.mode_effacement(), 'blanc', 'installée, la tâche compte sans effacer');
select is(private.regler_effacement('actif'), 'actif', 'activée');
select is((select string_agg(command, '|') from cron.job where jobname = 'effacement-quotidien'),
  'select private.effacer_chaque_jour(p_blanc => false)', 'une seule tâche, qui efface vraiment');
select is(private.regler_effacement('arret'), 'arret', 'arrêtée');
select is(private.regler_effacement('arret'), 'arret', 'même deux fois');
select throws_ok($$select private.regler_effacement('Actif')$$, '22023', null, 'un mode inconnu est refusé');
select is(private.regler_effacement('blanc'), 'blanc', 'remise à blanc');
select is((select string_agg(command, '|') from cron.job where jobname = 'effacement-quotidien'),
  'select private.effacer_chaque_jour(p_blanc => true)', 'une seule tâche, qui compte');

-- ——— À blanc : rien ne bouge, et les nombres sont ceux d'un vrai passage ———
select private.effacer_chaque_jour();
select is((select count(*)::int from avant a where pg_temp.contenu(a.l) = a.tout), 5, 'à blanc : aucune ligne changée');
select is(public.etat_effacement(), 'ok', 'veilleur, à blanc : ok tant que personne n''attend');
select private.regler_effacement('arret');
select is(public.etat_effacement(), 'alerte', 'veilleur, arrêté : alerte aussitôt, même après un bon passage');
select private.regler_effacement('actif');
select is(public.etat_effacement(), 'ok', 'veilleur, actif : ok');
select private.regler_effacement('blanc');
select is(pg_temp.comptes(), '11,12,13,14,15,16,17,18,19,1a,1b', 'ni aucun compte');
select ok((select bool_and(a_blanc) from private.effacements), 'le journal dit « à blanc »');
select is(pg_temp.dernier(), pg_temp.pour_voir(), 'le mode à blanc annonce exactement le vrai passage');
select matches(pg_temp.dernier(), 'comptes ok 1/2, .*familles ok 1/[1-9]', 'deux comptes et une famille');

-- ——— Un type qui échoue : rien de lui n'est effacé, les autres passent ———
create function pg_temp.panne() returns trigger language plpgsql as $$
begin
  raise exception 'Inventé b1@example.test %', old.famille_id using detail = 'Inventé', errcode = '23514';
end
$$;
create trigger panne before delete on public.defis for each row execute function pg_temp.panne();
select lives_ok('select private.effacer_chaque_jour(false)', 'un type en panne : le passage va au bout');
select ok(pg_temp.intacte('b'), 'B est entière, pas à moitié effacée');
select ok(exists (select 1 from auth.users where id = pg_temp.c('bf')), 'sa tablette aussi');
select is((select string_agg(type || ' ' || etat, ', ' order by type) from private.effacements where not a_blanc),
  'codes ok, comptes ok, demandes ok, familles erreur', 'les autres types ont réussi');
select is((select erreur from private.effacements where etat = 'erreur'), '23514', 'l''erreur est visible');
select is(public.etat_effacement(), 'alerte', 'veilleur : une erreur au dernier passage');
select unalike((select string_agg(j::text, ' ') from private.effacements j), '%nvent%', 'sans prénom');
select unalike((select string_agg(j::text, ' ') from private.effacements j), '%@%', 'sans e-mail');
select unalike((select string_agg(j::text, ' ') from private.effacements j), '%0000-0000%', 'sans identifiant');
drop trigger panne on public.defis;

-- ——— Le vrai passage ———
select private.effacer_chaque_jour(false);
select is(pg_temp.pleines('b'), 'invitations_parents,parents', 'B, retrait de 8 jours : tout est effacé');
select ok((select consentement_le is not null and retrait_demande_le is not null from public.familles
  where id = pg_temp.f('b')), 'B : il reste la famille, avec accord et retrait datés');
select ok(exists (select 1 from auth.users where id = pg_temp.c('b1')), 'B : et le compte du parent');
select ok(not exists (select 1 from auth.users where id = pg_temp.c('bf')), 'B : le compte de sa tablette est parti');
select ok(pg_temp.intacte('a'), 'A, active et du même groupe : intacte');
select ok(pg_temp.intacte('c'), 'C, retrait de 6 jours : intacte');
select ok(pg_temp.intacte('d'), 'D, accord redonné : intacte');
select ok(pg_temp.intacte('e'), 'E, active : intacte');
select is((select count(*)::int from auth.users where email like 'tablette-_@tablettes.invalid'), 4,
  'les tablettes des autres familles gardent leur compte');
select is(pg_temp.comptes(), '12,13,14,15,16,17,19,1a,1b',
  'partis : jamais confirmés depuis 8 jours, seul ou avec une famille vide. Les autres restent');
select ok(not exists (select 1 from public.familles where id = 'f8000000-0000-0000-0000-000000000000'),
  'la famille neuve et vide est partie avec son compte');
select is((select string_agg(cible_id, ',' order by cible_id) from public.demandes where famille_id = pg_temp.f('a')),
  'q2,q6,q7', 'réponses : partent celles traitées, ou périmées sans avoir été reçues, depuis plus de 30 jours');
select is(public.etat_effacement(), 'ok', 'veilleur : un passage réussi remet à ok');
select is((select count(*)::int from public.invitations where famille_id = pg_temp.f('a')), 1,
  'un code de tablette part après un jour');
select is((select string_agg(right(id::text, 1), ',' order by id) from public.codes_grande_famille
  where famille_id = pg_temp.f('a')), '1,3', 'un vieux code de groupe reste si une famille attend encore sa réponse');
select is((select count(*)::int from public.invitations_parents where famille_id = pg_temp.f('a')), 1,
  'une invitation de parent part après 30 jours');

-- ——— Une seconde fois : rien ———
create temp table apres as select l, pg_temp.contenu(l) as tout from unnest(array['a', 'b', 'c', 'd', 'e']) l;
select private.effacer_chaque_jour(false);
select is(pg_temp.dernier(), 'codes ok 0/0, comptes ok 0/0, demandes ok 0/0, familles ok 0/0',
  'relancer n''efface rien');
select is((select count(*)::int from apres a where pg_temp.contenu(a.l) = a.tout), 5, 'et ne change rien');

-- ——— Le garde-fou ———
-- trois familles d'un coup, au-dessus de deux ; et une réponse de plus à nettoyer
update public.familles set retrait_demande_le = now() - interval '8 days'
  where id in (pg_temp.f('a'), pg_temp.f('d'), pg_temp.f('e'));
update public.demandes set traitee_le = now() - interval '31 days' where cible_id = 'q2';
delete from apres;
insert into apres select l, pg_temp.contenu(l) from unnest(array['a', 'b', 'c', 'd', 'e']) l;
select private.effacer_chaque_jour(false);
select is((select count(*)::int from apres a where pg_temp.contenu(a.l) = a.tout), 5,
  'trois familles d''un coup : rien n''est effacé, d''aucun type');
select matches(pg_temp.dernier(), 'passage bloque 3/0', 'et l''alerte dit combien');
select ok((select bool_and(a_blanc) from private.effacements
  where passage_le = (select max(passage_le) from private.effacements)), 'le passage bloqué n''a fait que compter');
select pg_temp.etre('a1');
select ok((public.suivi_effacement() ->> 'alerte')::boolean, 'le suivi lève l''alerte');
select is(public.etat_effacement(), 'alerte', 'le veilleur aussi');
select pg_temp.etre('');
select private.effacer_chaque_jour(false, p_max_familles => 3);
select is((select string_agg(left(famille_id::text, 2), ',') from public.copies), 'fc',
  'après vérification, un passage à la main avec un seuil plus haut efface ; C reste');
-- six comptes d'un coup, au-dessus de cinq
insert into auth.users (id, email, created_at)
  select pg_temp.c('2' || n), 'lot' || n || '@example.test', now() - interval '9 days' from generate_series(1, 6) n;
select private.effacer_chaque_jour(false);
select is((select count(*)::int from auth.users where email like 'lot%'), 6, 'six comptes d''un coup : rien non plus');

-- ——— Le suivi ———
select pg_temp.etre('a1');
create temp table suivi as select public.suivi_effacement() as s;
select is((select s ->> 'mode' from suivi), 'blanc', 'suivi : le mode');
select is((select s -> 'attente' from suivi), jsonb_build_array(jsonb_build_object(
  'le', ((now() + interval '1 day') at time zone 'utc')::date, 'familles', 1)), 'suivi : C sera effacée demain');
select is((select s ->> 'retard' from suivi), 'false', 'suivi : un passage vient d''avoir lieu');
select unalike((select s::text from suivi), '%0000-0000%', 'suivi : aucun identifiant');
-- le dernier passage est bloqué : un passage à blanc, sans alerte, sert de départ
delete from auth.users where email like 'lot%';
select private.effacer_chaque_jour();
select is(public.etat_effacement(), 'ok', 'départ : rien à signaler');
update private.effacements set passage_le = passage_le - interval '27 hours';
select is(public.suivi_effacement() ->> 'retard', 'true', 'suivi : aucun passage depuis 26 heures, il le dit');
select is(public.etat_effacement(), 'alerte', 'veilleur : un retard seul suffit');
update private.effacements set passage_le = passage_le + interval '27 hours';
update public.familles set retrait_demande_le = now() - interval '9 days' where id = pg_temp.f('c');
select is(public.suivi_effacement() ->> 'depassees', '1', 'suivi : une famille aurait dû être effacée hier');
select is(public.etat_effacement(), 'alerte', 'veilleur, à blanc : alerte dès qu''une famille attend trop');
select is(public.suivi_effacement() ->> 'etat', public.etat_effacement(), 'l''écran et le veilleur disent le même mot');
select pg_temp.etre('');
update private.effacements set passage_le = now() - interval '401 days';
select private.effacer_chaque_jour();
select is((select count(*)::int from private.effacements where passage_le < now() - interval '400 days'), 0,
  'le journal garde 400 jours');

select * from finish();
rollback;
