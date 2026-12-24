-- Effacer un enfant en ligne (migration 8). Données fabriquées.
-- Famille A : propriétaire …01, second parent …02, tablette …a1 (enfantA1 et enfantA2), tablette …a3 (enfantA3).
-- Famille B : parent …b0, tablette …b1, avec un enfant du même identifiant que chez A.
begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

insert into auth.users (id, email) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'proprietaire-a@example.test'),
  ('aaaaaaaa-0000-0000-0000-000000000002', 'parent-a@example.test'),
  ('aaaaaaaa-0000-0000-0000-0000000000a1', 'tablette-a1@example.test'),
  ('aaaaaaaa-0000-0000-0000-0000000000a3', 'tablette-a3@example.test'),
  ('bbbbbbbb-0000-0000-0000-0000000000b0', 'parent-b@example.test'),
  ('bbbbbbbb-0000-0000-0000-0000000000b1', 'tablette-b1@example.test'),
  ('cccccccc-0000-0000-0000-000000000001', 'sans-famille@example.test');
insert into public.familles (id, consentement_version, consentement_le, consentement_par) values
  ('fa000000-0000-0000-0000-000000000000', '1', now(), 'aaaaaaaa-0000-0000-0000-000000000001'),
  ('fb000000-0000-0000-0000-000000000000', '1', now(), 'bbbbbbbb-0000-0000-0000-0000000000b0');
insert into public.parents (famille_id, compte_id, role) values
  ('fa000000-0000-0000-0000-000000000000', 'aaaaaaaa-0000-0000-0000-000000000001', 'proprietaire'),
  ('fa000000-0000-0000-0000-000000000000', 'aaaaaaaa-0000-0000-0000-000000000002', 'parent'),
  ('fb000000-0000-0000-0000-000000000000', 'bbbbbbbb-0000-0000-0000-0000000000b0', 'proprietaire');
insert into public.appareils (id, famille_id, compte_id, relie_par) values
  ('da000000-0000-0000-0000-000000000001', 'fa000000-0000-0000-0000-000000000000',
   'aaaaaaaa-0000-0000-0000-0000000000a1', 'aaaaaaaa-0000-0000-0000-000000000001'),
  ('da000000-0000-0000-0000-000000000003', 'fa000000-0000-0000-0000-000000000000',
   'aaaaaaaa-0000-0000-0000-0000000000a3', 'aaaaaaaa-0000-0000-0000-000000000001'),
  ('db000000-0000-0000-0000-000000000001', 'fb000000-0000-0000-0000-000000000000',
   'bbbbbbbb-0000-0000-0000-0000000000b1', 'bbbbbbbb-0000-0000-0000-0000000000b0');
insert into public.appareil_enfants (appareil_id, famille_id, enfant_gid) values
  ('da000000-0000-0000-0000-000000000001', 'fa000000-0000-0000-0000-000000000000', 'enfantA1'),
  ('da000000-0000-0000-0000-000000000001', 'fa000000-0000-0000-0000-000000000000', 'enfantA2'),
  ('da000000-0000-0000-0000-000000000003', 'fa000000-0000-0000-0000-000000000000', 'enfantA3'),
  ('db000000-0000-0000-0000-000000000001', 'fb000000-0000-0000-0000-000000000000', 'enfantA1');
-- pour chaque enfant : une copie, une réponse et un élément de liste
insert into public.copies (famille_id, enfant_gid, contenu, version_format, appareil_id)
  select famille_id, enfant_gid, '{"v":1}', 3, appareil_id from public.appareil_enfants;
insert into public.demandes (id, famille_id, enfant_gid, type, decision, cible_id, cree_par)
  select gen_random_uuid(), famille_id, enfant_gid, 'habitude', 'accepter', 'q1',
    'aaaaaaaa-0000-0000-0000-000000000001' from public.appareil_enfants;
insert into public.reglages (famille_id, enfant_gid, genre, local_id, contenu)
  select famille_id, enfant_gid, 'recompense', 'r1', '{"t":"Parc","c":5}' from public.appareil_enfants;

create function pg_temp.restes() returns table (famille text, gid text, lignes bigint) language sql as $$
  select left(famille_id::text, 2), enfant_gid, count(*) from (
    select famille_id, enfant_gid from public.copies
    union all select famille_id, enfant_gid from public.demandes
    union all select famille_id, enfant_gid from public.reglages
    union all select famille_id, enfant_gid from public.appareil_enfants) t
  where left(famille_id::text, 2) in ('fa', 'fb')
  group by 1, 2 order by 1, 2
$$;

-- Qui n'a pas le droit.
set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
select throws_ok($$select public.effacer_enfant('enfantA1')$$, '42501', null, 'sans connexion : refusé');
reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"cccccccc-0000-0000-0000-000000000001","role":"authenticated"}';
select throws_ok($$select public.effacer_enfant('enfantA1')$$, '42501', null, 'sans famille : refusé');
set local request.jwt.claims = '{"sub":"aaaaaaaa-0000-0000-0000-0000000000a1","role":"authenticated"}';
select throws_ok($$select public.effacer_enfant('enfantA1')$$, '42501', null, 'une tablette : refusé');
set local request.jwt.claims = '{"sub":"bbbbbbbb-0000-0000-0000-0000000000b0","role":"authenticated"}';
select lives_ok($$select public.effacer_enfant('enfantA3')$$, 'le parent d''une autre famille');
reset role;
select results_eq(
  $$select * from pg_temp.restes()$$,
  $$values ('fa', 'enfantA1', 4::bigint), ('fa', 'enfantA2', 4), ('fa', 'enfantA3', 4), ('fb', 'enfantA1', 4)$$,
  'n''efface rien ailleurs');

-- L'un ou l'autre des parents efface un enfant : lui seul, et chez lui seulement.
set local role authenticated;
set local request.jwt.claims = '{"sub":"aaaaaaaa-0000-0000-0000-000000000002","role":"authenticated"}';
select lives_ok($$select public.effacer_enfant('enfantA1')$$, 'le second parent efface un enfant');
select lives_ok($$select public.effacer_enfant('enfantA1')$$, 'recommencer ne dérange rien');
reset role;
select results_eq(
  $$select * from pg_temp.restes()$$,
  $$values ('fa', 'enfantA2', 4::bigint), ('fa', 'enfantA3', 4), ('fb', 'enfantA1', 4)$$,
  'plus aucune ligne de cet enfant, les autres sont intacts');
select is_empty(
  $$select 1 from public.appareils where retire_le is not null and left(famille_id::text, 2) = 'fa'$$,
  'la tablette qui suit un autre enfant reste reliée');

-- Rien ne revient tout seul en ligne.
set local role authenticated;
select throws_ok(
  $$insert into public.demandes (id, famille_id, enfant_gid, type, decision, cible_id)
    values (gen_random_uuid(), 'fa000000-0000-0000-0000-000000000000', 'enfantA1', 'habitude', 'accepter', 'q2')$$,
  '42501', null, 'un téléphone resté ouvert ne répond plus pour lui');
select throws_ok(
  $$insert into public.reglages (famille_id, enfant_gid, genre, local_id, contenu)
    values ('fa000000-0000-0000-0000-000000000000', 'enfantA1', 'recompense', 'r2', '{"t":"Parc","c":5}')$$,
  '42501', null, 'ni n''ajoute à ses listes');
select lives_ok(
  $$insert into public.reglages (famille_id, enfant_gid, genre, local_id, contenu)
    values ('fa000000-0000-0000-0000-000000000000', 'enfantA2', 'recompense', 'r2', '{"t":"Parc","c":5}')$$,
  'mais il peut toujours pour l''autre enfant');
set local request.jwt.claims = '{"sub":"aaaaaaaa-0000-0000-0000-0000000000a1","role":"authenticated"}';
select throws_ok(
  $$insert into public.copies (famille_id, enfant_gid, contenu, version_format, appareil_id)
    values ('fa000000-0000-0000-0000-000000000000', 'enfantA1', '{"v":2}', 3,
      'da000000-0000-0000-0000-000000000001')$$, '42501', null, 'la tablette n''envoie plus sa copie');
select throws_ok(
  $$insert into public.reglages (famille_id, enfant_gid, genre, local_id, contenu)
    values ('fa000000-0000-0000-0000-000000000000', 'enfantA1', 'recompense', 'r3', '{"t":"Parc","c":5}')$$,
  '42501', null, 'ni ses listes');
select isnt_empty(
  $$update public.copies set contenu = '{"v":2}' where enfant_gid = 'enfantA2' returning 1$$,
  'elle continue pour l''autre enfant');

-- Le seul enfant d'une tablette : elle est retirée avec lui.
set local request.jwt.claims = '{"sub":"aaaaaaaa-0000-0000-0000-000000000001","role":"authenticated"}';
select lives_ok($$select public.effacer_enfant('enfantA3')$$, 'le propriétaire efface le seul enfant d''une tablette');
select results_eq(
  $$select id::text from public.appareils where retire_le is not null$$,
  $$values ('da000000-0000-0000-0000-000000000003')$$, 'cette tablette est retirée');

-- Le dernier enfant de la famille : la liste commune des malus part avec lui.
select lives_ok(
  $$insert into public.reglages (famille_id, enfant_gid, genre, local_id, contenu)
    values ('fa000000-0000-0000-0000-000000000000', 'FAMILLE', 'motif', 'm1', '{"t":"Dispute","c":2}')$$,
  'un malus commun');
select public.effacer_enfant('enfantA1');
select isnt_empty($$select 1 from public.reglages where genre = 'motif'$$, 'il reste tant qu''un enfant est suivi');
select public.effacer_enfant('enfantA2');
select is_empty($$select 1 from public.reglages$$, 'plus d''enfant : plus aucune liste');

select * from finish();
rollback;
