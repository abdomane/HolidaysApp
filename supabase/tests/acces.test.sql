-- Les 12 règles d'accès de docs/securite/conception-supabase.md (section 3). Toutes les données sont fabriquées.
-- Comptes : aaaaaaaa…01 propriétaire A, …02 second parent A, …a1 et …a2 tablettes A ; bbbbbbbb…01 propriétaire B,
-- …b1 tablette B ; cccccccc…01 un compte sans famille. Familles fa… et fb…, appareils da… et db…
begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

insert into auth.users (id, email) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'proprietaire-a@example.test'),
  ('aaaaaaaa-0000-0000-0000-000000000002', 'parent-a@example.test'),
  ('aaaaaaaa-0000-0000-0000-0000000000a1', 'tablette-a1@example.test'),
  ('aaaaaaaa-0000-0000-0000-0000000000a2', 'tablette-a2@example.test'),
  ('bbbbbbbb-0000-0000-0000-000000000001', 'proprietaire-b@example.test'),
  ('bbbbbbbb-0000-0000-0000-0000000000b1', 'tablette-b1@example.test'),
  ('cccccccc-0000-0000-0000-000000000001', 'sans-famille@example.test');

insert into public.familles (id, consentement_version, consentement_le, consentement_par) values
  ('fa000000-0000-0000-0000-000000000000', '1', now(), 'aaaaaaaa-0000-0000-0000-000000000001'),
  ('fb000000-0000-0000-0000-000000000000', '1', now(), 'bbbbbbbb-0000-0000-0000-000000000001');
insert into public.parents (famille_id, compte_id, role) values
  ('fa000000-0000-0000-0000-000000000000', 'aaaaaaaa-0000-0000-0000-000000000001', 'proprietaire'),
  ('fa000000-0000-0000-0000-000000000000', 'aaaaaaaa-0000-0000-0000-000000000002', 'parent'),
  ('fb000000-0000-0000-0000-000000000000', 'bbbbbbbb-0000-0000-0000-000000000001', 'proprietaire');
insert into public.appareils (id, famille_id, compte_id, relie_par) values
  ('da000000-0000-0000-0000-000000000001', 'fa000000-0000-0000-0000-000000000000',
   'aaaaaaaa-0000-0000-0000-0000000000a1', 'aaaaaaaa-0000-0000-0000-000000000001'),
  ('da000000-0000-0000-0000-000000000002', 'fa000000-0000-0000-0000-000000000000',
   'aaaaaaaa-0000-0000-0000-0000000000a2', 'aaaaaaaa-0000-0000-0000-000000000001'),
  ('db000000-0000-0000-0000-000000000001', 'fb000000-0000-0000-0000-000000000000',
   'bbbbbbbb-0000-0000-0000-0000000000b1', 'bbbbbbbb-0000-0000-0000-000000000001');
insert into public.appareil_enfants (appareil_id, famille_id, enfant_gid) values
  ('da000000-0000-0000-0000-000000000001', 'fa000000-0000-0000-0000-000000000000', 'enfantA1'),
  ('da000000-0000-0000-0000-000000000002', 'fa000000-0000-0000-0000-000000000000', 'enfantA2'),
  ('db000000-0000-0000-0000-000000000001', 'fb000000-0000-0000-0000-000000000000', 'enfantB1');
insert into public.copies (famille_id, enfant_gid, contenu, version_format, appareil_id) values
  ('fa000000-0000-0000-0000-000000000000', 'enfantA1', '{"v":1}', 3, 'da000000-0000-0000-0000-000000000001'),
  ('fa000000-0000-0000-0000-000000000000', 'enfantA2', '{"v":2}', 3, 'da000000-0000-0000-0000-000000000002'),
  ('fa000000-0000-0000-0000-000000000000', 'enfantA3', '{"v":3}', 3, 'da000000-0000-0000-0000-000000000002'),
  ('fb000000-0000-0000-0000-000000000000', 'enfantB1', '{"v":4}', 3, 'db000000-0000-0000-0000-000000000001');
insert into public.demandes (id, famille_id, enfant_gid, type, decision, cible_id, cree_par) values
  ('d0000000-0000-0000-0000-000000000001', 'fa000000-0000-0000-0000-000000000000', 'enfantA1',
   'habitude', 'accepter', 'h1', 'aaaaaaaa-0000-0000-0000-000000000001'),
  ('d0000000-0000-0000-0000-000000000002', 'fa000000-0000-0000-0000-000000000000', 'enfantA2',
   'habitude', 'accepter', 'h2', 'aaaaaaaa-0000-0000-0000-000000000001');
insert into public.demandes (id, famille_id, enfant_gid, type, decision, cible_id, cree_par, cree_le, expire_le)
values ('d0000000-0000-0000-0000-000000000009', 'fa000000-0000-0000-0000-000000000000', 'enfantA1',
  'action', 'accepter', 'vieille', 'aaaaaaaa-0000-0000-0000-000000000001', now() - interval '9 days',
  now() - interval '2 days');
-- codes : valable, périmé, déjà utilisé
insert into public.invitations (famille_id, empreinte_code, cree_par, cree_le, expire_le, utilisee_le) values
  ('fa000000-0000-0000-0000-000000000000', repeat('1', 64), 'aaaaaaaa-0000-0000-0000-000000000001',
   now(), now() + interval '10 minutes', null),
  ('fa000000-0000-0000-0000-000000000000', repeat('2', 64), 'aaaaaaaa-0000-0000-0000-000000000001',
   now() - interval '1 hour', now() - interval '50 minutes', null),
  ('fa000000-0000-0000-0000-000000000000', repeat('3', 64), 'aaaaaaaa-0000-0000-0000-000000000001',
   now(), now() + interval '10 minutes', now());

-- 1. Toutes les tables ont la RLS activée.
select tables_are('public', array[
  'familles', 'parents', 'appareils', 'appareil_enfants', 'invitations', 'copies', 'demandes',
  'decors', 'reglages',
  'invitations_parents', 'grandes_familles', 'codes_grande_famille', 'grande_famille_membres', 'participants', 'defis', 'malus_notes', 'partages'
], '1. les tables du suivi, les décors, les réglages et la grande famille, et elles seules');
select is_empty(
  $$select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind in ('r', 'p', 'v', 'm') and not c.relrowsecurity$$,
  '1. aucune table sans RLS');

-- 2. Sans connexion, aucune lecture ni écriture.
select is_empty(
  $$select c.relname, d.droit from pg_class c join pg_namespace n on n.oid = c.relnamespace
    cross join (values ('select'), ('insert'), ('update'), ('delete'), ('truncate')) d(droit)
    where n.nspname = 'public' and c.relkind in ('r', 'p', 'v', 'm')
      and has_table_privilege('anon', c.oid, d.droit)$$,
  '2. la clé publique seule n''a aucun droit sur les tables');
set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
select throws_ok($$select * from public.familles$$, '42501', null, '2. sans connexion : pas de lecture des familles');
select throws_ok($$select * from public.copies$$, '42501', null, '2. sans connexion : pas de lecture des copies');
select throws_ok(
  $$insert into public.demandes (id, famille_id, enfant_gid, type, decision, cible_id)
    values (gen_random_uuid(), 'fa000000-0000-0000-0000-000000000000', 'enfantA1', 'habitude', 'accepter', 'x')$$,
  '42501', null, '2. sans connexion : pas de demande');
select throws_ok(
  $$select public.consommer_invitation(repeat('1', 64))$$,
  '42501', null, '2. sans connexion : pas d''appairage');

-- 3. Un compte sans famille ne voit rien et ne crée rien.
reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"cccccccc-0000-0000-0000-000000000001","role":"authenticated"}';
select is_empty(
  $$select 1 from public.familles union all select 1 from public.parents union all select 1 from public.appareils
    union all select 1 from public.appareil_enfants union all select 1 from public.copies
    union all select 1 from public.demandes$$,
  '3. sans famille : rien à voir');
select throws_ok(
  $$insert into public.familles (consentement_version, consentement_le, consentement_par)
    values ('1', now(), 'cccccccc-0000-0000-0000-000000000001')$$,
  '42501', null, '3. sans famille : pas de famille à créer');
select throws_ok(
  $$insert into public.copies (famille_id, enfant_gid, contenu, version_format, appareil_id)
    values ('fa000000-0000-0000-0000-000000000000', 'intrus01', '{}', 3, 'da000000-0000-0000-0000-000000000001')$$,
  '42501', null, '3. sans famille : pas de copie');
select throws_ok(
  $$insert into public.demandes (id, famille_id, enfant_gid, type, decision, cible_id)
    values (gen_random_uuid(), 'fa000000-0000-0000-0000-000000000000', 'enfantA1', 'habitude', 'accepter', 'x')$$,
  '42501', null, '3. sans famille : pas de demande');

-- 4. Un parent de la famille B ne voit ni ne modifie rien de la famille A.
set local request.jwt.claims = '{"sub":"bbbbbbbb-0000-0000-0000-000000000001","role":"authenticated"}';
select is_empty(
  $$select 1 from public.familles where id = 'fa000000-0000-0000-0000-000000000000'
    union all select 1 from public.parents where famille_id = 'fa000000-0000-0000-0000-000000000000'
    union all select 1 from public.appareils where famille_id = 'fa000000-0000-0000-0000-000000000000'
    union all select 1 from public.appareil_enfants where famille_id = 'fa000000-0000-0000-0000-000000000000'
    union all select 1 from public.copies where famille_id = 'fa000000-0000-0000-0000-000000000000'
    union all select 1 from public.demandes where famille_id = 'fa000000-0000-0000-0000-000000000000'$$,
  '4. famille B : aucune ligne de la famille A');
select throws_ok(
  $$update public.familles set consentement_version = '9'
    where id = 'fa000000-0000-0000-0000-000000000000'$$,
  '42501', null, '4. famille B : ne modifie pas la famille A');
select is_empty(
  $$delete from public.copies where famille_id = 'fa000000-0000-0000-0000-000000000000' returning 1$$,
  '4. famille B : n''efface pas les copies de A');
select is_empty(
  $$update public.appareils set retire_le = now()
    where famille_id = 'fa000000-0000-0000-0000-000000000000' returning 1$$,
  '4. famille B : ne retire pas les tablettes de A');
select is_empty(
  $$update public.demandes set statut = 'annulee'
    where famille_id = 'fa000000-0000-0000-0000-000000000000' returning 1$$,
  '4. famille B : n''annule pas les demandes de A');
select is_empty(
  $$delete from public.parents where famille_id = 'fa000000-0000-0000-0000-000000000000' returning 1$$,
  '4. famille B : ne retire pas les parents de A');
select throws_ok(
  $$insert into public.demandes (id, famille_id, enfant_gid, type, decision, cible_id)
    values (gen_random_uuid(), 'fa000000-0000-0000-0000-000000000000', 'enfantA1', 'habitude', 'accepter', 'x')$$,
  '42501', null, '4. famille B : pas de demande chez A');

-- 5. Un parent non propriétaire ne peut ni inviter, ni retirer un parent, ni supprimer la famille.
set local request.jwt.claims = '{"sub":"aaaaaaaa-0000-0000-0000-000000000002","role":"authenticated"}';
select is((select count(*) from public.copies), 3::bigint, '5. le second parent voit les copies de sa famille');
select is_empty($$delete from public.familles returning 1$$, '5. second parent : ne supprime pas la famille');
select is_empty($$delete from public.parents returning 1$$, '5. second parent : ne retire aucun parent');
select is_empty(
  $$update public.parents set role = 'proprietaire' returning 1$$,
  '5. second parent : ne se nomme pas propriétaire');
select throws_ok(
  $$update public.familles set consentement_version = '9'$$,
  '42501', null, '5. second parent : ne modifie pas la famille en direct');
select throws_ok(
  $$insert into public.parents (famille_id, compte_id, role)
    values ('fa000000-0000-0000-0000-000000000000', 'cccccccc-0000-0000-0000-000000000001', 'parent')$$,
  '42501', null, '5. second parent : n''invite personne');

-- 6. Un parent ne peut ni créer ni modifier une copie (il peut la supprimer).
set local request.jwt.claims = '{"sub":"aaaaaaaa-0000-0000-0000-000000000001","role":"authenticated"}';
select throws_ok(
  $$insert into public.copies (famille_id, enfant_gid, contenu, version_format, appareil_id)
    values ('fa000000-0000-0000-0000-000000000000', 'enfantA9', '{}', 3, 'da000000-0000-0000-0000-000000000001')$$,
  '42501', null, '6. un parent ne crée pas de copie');
select is_empty($$update public.copies set contenu = '{"v":99}' returning 1$$, '6. un parent ne modifie pas de copie');
select results_eq(
  $$delete from public.copies where enfant_gid = 'enfantA3' returning enfant_gid$$,
  array['enfantA3'], '6. un parent peut supprimer une copie');

-- 7. Une tablette n'écrit que la copie de ses enfants, et ne lit ni le frère ou la sœur non relié, ni les parents.
set local request.jwt.claims = '{"sub":"aaaaaaaa-0000-0000-0000-0000000000a1","role":"authenticated"}';
select results_eq($$select enfant_gid from public.copies$$, array['enfantA1'], '7. elle ne lit que son enfant');
select is_empty(
  $$select 1 from public.familles union all select 1 from public.parents$$,
  '7. elle ne lit ni la famille ni les parents');
select is((select count(*) from public.appareils), 1::bigint, '7. elle ne voit que sa propre ligne');
select lives_ok(
  $$insert into public.copies (famille_id, enfant_gid, contenu, version_format, appareil_id)
    values ('fa000000-0000-0000-0000-000000000000', 'enfantA1', '{"v":10}', 3, 'da000000-0000-0000-0000-000000000001')
    on conflict (famille_id, enfant_gid) do update
    set contenu = excluded.contenu, version_format = excluded.version_format, appareil_id = excluded.appareil_id$$,
  '7. elle remplace la copie de son enfant');
select is((select contenu ->> 'v' from public.copies), '10', '7. la copie est à jour');
select ok((select vu_le is not null from public.appareils), '7. la date du dernier envoi est posée par le serveur');
select throws_ok(
  $$insert into public.copies (famille_id, enfant_gid, contenu, version_format, appareil_id)
    values ('fa000000-0000-0000-0000-000000000000', 'enfantA2', '{}', 3, 'da000000-0000-0000-0000-000000000001')$$,
  '42501', null, '7. elle n''écrit pas la copie de la fratrie non reliée');
select is_empty(
  $$update public.copies set contenu = '{}' where enfant_gid = 'enfantA2' returning 1$$,
  '7. elle ne remplace pas la copie de la fratrie non reliée');
select throws_ok(
  $$insert into public.copies (famille_id, enfant_gid, contenu, version_format, appareil_id)
    values ('fb000000-0000-0000-0000-000000000000', 'enfantB1', '{}', 3, 'da000000-0000-0000-0000-000000000001')$$,
  '42501', null, '7. elle n''écrit pas dans une autre famille');
select throws_ok(
  $$update public.copies set appareil_id = 'da000000-0000-0000-0000-000000000002' where enfant_gid = 'enfantA1'$$,
  '42501', null, '7. elle ne se fait pas passer pour une autre tablette');
select is_empty($$delete from public.copies returning 1$$, '7. elle n''efface pas de copie');

-- 8. Une tablette ne peut pas créer de demande, ni en modifier autre chose que le statut.
select results_eq(
  $$select cible_id from public.demandes order by 1$$,
  array['h1', 'vieille'], '8. elle ne lit que les demandes de son enfant');
select throws_ok(
  $$insert into public.demandes (id, famille_id, enfant_gid, type, decision, cible_id)
    values (gen_random_uuid(), 'fa000000-0000-0000-0000-000000000000', 'enfantA1', 'habitude', 'accepter', 'x')$$,
  '42501', null, '8. elle ne crée pas de demande');
select throws_ok(
  $$update public.demandes set decision = 'refuser' where cible_id = 'h1'$$,
  '42501', null, '8. elle ne change pas la décision');
select throws_ok(
  $$update public.demandes set pieces = 20 where cible_id = 'h1'$$,
  '42501', null, '8. elle ne change pas les pièces');
select throws_ok(
  $$update public.demandes set statut = 'annulee' where cible_id = 'h1'$$,
  '42501', null, '8. elle n''annule pas une demande');
select is_empty(
  $$update public.demandes set statut = 'appliquee' where cible_id = 'h2' returning 1$$,
  '8. elle ne répond pas pour la fratrie non reliée');
select lives_ok(
  $$update public.demandes set statut = 'appliquee' where cible_id = 'h1'$$, '8. elle répond « appliquée »');
select lives_ok(
  $$update public.demandes set statut = 'appliquee' where cible_id = 'h1'$$,
  '8. la même réponse renvoyée ne gêne pas');
select throws_ok(
  $$update public.demandes set statut = 'impossible' where cible_id = 'h1'$$,
  '23514', null, '8. une demande traitée ne change plus');
select ok(
  (select traitee_le is not null from public.demandes where cible_id = 'h1'),
  '8. la date de réponse est posée par le serveur');

-- Demandes côté parent : pas de doublon, pas de fausse réponse, une demande périmée ne bloque pas.
set local request.jwt.claims = '{"sub":"aaaaaaaa-0000-0000-0000-000000000001","role":"authenticated"}';
select lives_ok(
  $$insert into public.demandes (id, famille_id, enfant_gid, type, decision, cible_id, pieces)
    values ('d0000000-0000-0000-0000-000000000003', 'fa000000-0000-0000-0000-000000000000', 'enfantA1',
      'action', 'accepter', 'b1', 2)$$,
  'un parent crée une demande');
select lives_ok(
  $$insert into public.demandes (id, famille_id, enfant_gid, type, decision, cible_id, pieces)
    values ('d0000000-0000-0000-0000-000000000003', 'fa000000-0000-0000-0000-000000000000', 'enfantA1',
      'action', 'accepter', 'b1', 2)
    on conflict (id) do nothing$$,
  'la même demande renvoyée ne gêne pas');
select throws_ok(
  $$insert into public.demandes (id, famille_id, enfant_gid, type, decision, cible_id)
    values (gen_random_uuid(), 'fa000000-0000-0000-0000-000000000000', 'enfantA1', 'action', 'refuser', 'b1')$$,
  '23505', null, 'une seule demande en attente par ligne visée');
select throws_ok(
  $$update public.demandes set statut = 'appliquee' where cible_id = 'b1'$$,
  '42501', null, 'un parent ne répond pas à la place de la tablette');
select lives_ok(
  $$insert into public.demandes (id, famille_id, enfant_gid, type, decision, cible_id)
    values (gen_random_uuid(), 'fa000000-0000-0000-0000-000000000000', 'enfantA1', 'action', 'accepter', 'vieille')$$,
  'une demande périmée n''empêche pas d''en faire une nouvelle');
select is(
  (select statut from public.demandes where id = 'd0000000-0000-0000-0000-000000000009'),
  'annulee', 'la demande périmée est annulée');
select lives_ok(
  $$insert into public.demandes (id, famille_id, enfant_gid, type, decision, cible_id) values
    (gen_random_uuid(), 'fa000000-0000-0000-0000-000000000000', 'enfantA1', 'recompense', 'accepter', 'q1'),
    (gen_random_uuid(), 'fa000000-0000-0000-0000-000000000000', 'enfantA1', 'recompense', 'refuser', 'q2')$$,
  'un parent accorde ou refuse une récompense');
select throws_ok(
  $$insert into public.demandes (id, famille_id, enfant_gid, type, decision, cible_id, pieces)
    values (gen_random_uuid(), 'fa000000-0000-0000-0000-000000000000', 'enfantA1', 'recompense', 'accepter', 'q3', 5)$$,
  '23514', null, 'une récompense ne porte aucun nombre de pièces');
select throws_ok(
  $$insert into public.demandes (id, famille_id, enfant_gid, type, decision, cible_id)
    values (gen_random_uuid(), 'fa000000-0000-0000-0000-000000000000', 'enfantA1', 'malus', 'accepter', 'q4')$$,
  '23514', null, 'un type inconnu est refusé');

-- 10. Une invitation expirée ou déjà utilisée est refusée.
select throws_ok($$select * from public.invitations$$, '42501', null, '10. un parent ne lit pas les invitations');
select throws_ok(
  $$select public.consommer_invitation(repeat('1', 64))$$,
  '42501', null, '10. seul le serveur consomme un code');
reset role;
set local role service_role;
set local request.jwt.claims = '{"role":"service_role"}';
select is(public.consommer_invitation(repeat('2', 64)), null::uuid, '10. un code périmé est refusé');
select is(public.consommer_invitation(repeat('3', 64)), null::uuid, '10. un code déjà utilisé est refusé');
select is(
  public.consommer_invitation(repeat('1', 64)), 'fa000000-0000-0000-0000-000000000000'::uuid,
  '10. un code valable donne sa famille');
select is(public.consommer_invitation(repeat('1', 64)), null::uuid, '10. et ne sert qu''une fois');
reset role;
select throws_ok(
  $$insert into public.invitations (famille_id, empreinte_code, cree_par)
    values ('fa000000-0000-0000-0000-000000000000', 'CODE-EN-CLAIR', 'aaaaaaaa-0000-0000-0000-000000000001')$$,
  '23514', null, '10. un code en clair ne peut pas être enregistré');
select throws_ok(
  $$insert into public.invitations (famille_id, empreinte_code, cree_par, expire_le)
    values ('fa000000-0000-0000-0000-000000000000', repeat('4', 64), 'aaaaaaaa-0000-0000-0000-000000000001',
      now() + interval '1 day')$$,
  '23514', null, '10. un code ne vaut pas plus de 10 minutes');

-- 11. Une copie trop grosse est refusée.
set local role authenticated;
set local request.jwt.claims = '{"sub":"aaaaaaaa-0000-0000-0000-0000000000a2","role":"authenticated"}';
select throws_ok(
  $$update public.copies set contenu = jsonb_build_object('x', repeat('a', 1100000)) where enfant_gid = 'enfantA2'$$,
  '23514', null, '11. plus de 1 Mo : refusé');
select lives_ok(
  $$update public.copies set contenu = jsonb_build_object('x', repeat('a', 500000)) where enfant_gid = 'enfantA2'$$,
  '11. 500 Ko : accepté');

-- 9. Une tablette retirée ne lit et n'écrit plus rien, immédiatement. Le second parent peut la retirer (vol).
set local request.jwt.claims = '{"sub":"aaaaaaaa-0000-0000-0000-000000000002","role":"authenticated"}';
select results_eq(
  $$update public.appareils set retire_le = now() where id = 'da000000-0000-0000-0000-000000000001'
    returning id::text$$,
  array['da000000-0000-0000-0000-000000000001'], '9. le second parent retire une tablette');
select is_empty(
  $$select 1 from public.appareil_enfants where appareil_id = 'da000000-0000-0000-0000-000000000001'$$,
  '9. ses enfants lui sont retirés');
select lives_ok(
  $$update public.appareils set retire_le = null where id = 'da000000-0000-0000-0000-000000000001'$$,
  '9. tentative de retour en arrière');
select ok(
  (select retire_le is not null from public.appareils where id = 'da000000-0000-0000-0000-000000000001'),
  '9. un retrait ne s''annule pas');
set local request.jwt.claims = '{"sub":"aaaaaaaa-0000-0000-0000-0000000000a1","role":"authenticated"}';
select is_empty(
  $$select 1 from public.copies union all select 1 from public.demandes union all select 1 from public.appareils
    union all select 1 from public.appareil_enfants$$,
  '9. tablette retirée : plus rien à lire');
select throws_ok(
  $$insert into public.copies (famille_id, enfant_gid, contenu, version_format, appareil_id)
    values ('fa000000-0000-0000-0000-000000000000', 'enfantA1', '{}', 3, 'da000000-0000-0000-0000-000000000001')
    on conflict (famille_id, enfant_gid) do update set contenu = excluded.contenu$$,
  '42501', null, '9. tablette retirée : plus d''envoi');
select is_empty($$update public.copies set contenu = '{}' returning 1$$, '9. tablette retirée : plus de modification');
select is_empty(
  $$update public.demandes set statut = 'appliquee' returning 1$$,
  '9. tablette retirée : plus de réponse aux demandes');

-- Toujours au moins un propriétaire.
set local request.jwt.claims = '{"sub":"aaaaaaaa-0000-0000-0000-000000000001","role":"authenticated"}';
set constraints all immediate;
select throws_ok(
  $$delete from public.parents where compte_id = 'aaaaaaaa-0000-0000-0000-000000000001'$$,
  '23514', null, 'le dernier propriétaire ne peut pas partir');
select throws_ok(
  $$update public.parents set role = 'parent' where compte_id = 'aaaaaaaa-0000-0000-0000-000000000001'$$,
  '23514', null, 'le dernier propriétaire ne peut pas se rétrograder');

-- 12. Supprimer une famille efface toutes ses lignes.
select results_eq(
  $$delete from public.familles returning id::text$$,
  array['fa000000-0000-0000-0000-000000000000'], '12. le propriétaire supprime sa famille');
reset role;
select is_empty(
  $$select 1 from public.parents where famille_id = 'fa000000-0000-0000-0000-000000000000'
    union all select 1 from public.appareils where famille_id = 'fa000000-0000-0000-0000-000000000000'
    union all select 1 from public.appareil_enfants where famille_id = 'fa000000-0000-0000-0000-000000000000'
    union all select 1 from public.invitations where famille_id = 'fa000000-0000-0000-0000-000000000000'
    union all select 1 from public.copies where famille_id = 'fa000000-0000-0000-0000-000000000000'
    union all select 1 from public.demandes where famille_id = 'fa000000-0000-0000-0000-000000000000'$$,
  '12. plus aucune ligne de la famille');
select is(
  (select count(*) from public.copies where famille_id = 'fb000000-0000-0000-0000-000000000000'),
  1::bigint, '12. l''autre famille est intacte');

select * from finish();
rollback;
