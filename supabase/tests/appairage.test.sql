-- Relier une tablette (section 4 de la conception) : créer un code, puis rattacher la tablette. Données fabriquées.
-- Famille fa… : propriétaire …01, second parent …02, tablette …a1 (enfantA1 et enfantA2). Famille fb… : tablette …b1,
-- avec le même identifiant d'enfant « enfantA1 ». …a3 : compte de la nouvelle tablette. cccccccc… : sans famille.
begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

insert into auth.users (id, email) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'proprietaire-a@example.test'),
  ('aaaaaaaa-0000-0000-0000-000000000002', 'parent-a@example.test'),
  ('aaaaaaaa-0000-0000-0000-0000000000a1', 'tablette-a1@example.test'),
  ('aaaaaaaa-0000-0000-0000-0000000000a3', 'tablette-a3@example.test'),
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
  ('db000000-0000-0000-0000-000000000001', 'fb000000-0000-0000-0000-000000000000',
   'bbbbbbbb-0000-0000-0000-0000000000b1', 'bbbbbbbb-0000-0000-0000-000000000001');
insert into public.appareil_enfants (appareil_id, famille_id, enfant_gid) values
  ('da000000-0000-0000-0000-000000000001', 'fa000000-0000-0000-0000-000000000000', 'enfantA1'),
  ('da000000-0000-0000-0000-000000000001', 'fa000000-0000-0000-0000-000000000000', 'enfantA2'),
  ('db000000-0000-0000-0000-000000000001', 'fb000000-0000-0000-0000-000000000000', 'enfantA1');
-- un code de la veille (à effacer) et un code périmé du jour (à garder)
insert into public.invitations (famille_id, empreinte_code, cree_par, cree_le, expire_le) values
  ('fa000000-0000-0000-0000-000000000000', repeat('4', 64), 'aaaaaaaa-0000-0000-0000-000000000001',
   now() - interval '2 days', now() - interval '2 days' + interval '10 minutes'),
  ('fa000000-0000-0000-0000-000000000000', repeat('5', 64), 'aaaaaaaa-0000-0000-0000-000000000001',
   now() - interval '1 hour', now() - interval '50 minutes');

-- Qui peut créer un code.
set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
select throws_ok($$select public.creer_code()$$, '42501', null, 'sans connexion : pas de code');
reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"aaaaaaaa-0000-0000-0000-0000000000a1","role":"authenticated"}';
select throws_ok($$select public.creer_code()$$, '42501', null, 'une tablette ne crée pas de code');
set local request.jwt.claims = '{"sub":"cccccccc-0000-0000-0000-000000000001","role":"authenticated"}';
select throws_ok($$select public.creer_code()$$, '42501', null, 'un compte sans famille ne crée pas de code');

set local request.jwt.claims = '{"sub":"aaaaaaaa-0000-0000-0000-000000000001","role":"authenticated"}';
select set_config('essai.code', public.creer_code(), true);
set local request.jwt.claims = '{"sub":"aaaaaaaa-0000-0000-0000-000000000002","role":"authenticated"}';
select set_config('essai.code2', public.creer_code(), true);
select throws_ok(
  $$select public.relier_appareil(repeat('1', 64), 'aaaaaaaa-0000-0000-0000-0000000000a3', null, '{enfantA1}')$$,
  '42501', null, 'un parent ne rattache pas une tablette lui-même');
reset role;

select matches(current_setting('essai.code'), '^[ABCDEFGHJKMNPQRSTUVWXYZ2-9]{12}$',
  'le code a 12 caractères, sans 0, O, 1, I ni L');
select isnt(current_setting('essai.code'), current_setting('essai.code2'), 'deux codes diffèrent');
select results_eq(
  $$select famille_id, cree_par, expire_le - cree_le, utilisee_le from public.invitations
    where empreinte_code = encode(sha256(convert_to(current_setting('essai.code'), 'UTF8')), 'hex')$$,
  $$values ('fa000000-0000-0000-0000-000000000000'::uuid, 'aaaaaaaa-0000-0000-0000-000000000001'::uuid,
    interval '10 minutes', null::timestamptz)$$,
  'la base garde l''empreinte, pour 10 minutes, au nom du parent');
select is_empty($$select 1 from public.invitations where empreinte_code = repeat('4', 64)$$,
  'les codes de la veille sont effacés');
select isnt_empty($$select 1 from public.invitations where empreinte_code = repeat('5', 64)$$,
  'ceux du jour restent');

-- Rattacher la tablette, une fois le code consommé par la fonction du serveur.
select set_config('essai.empreinte',
  encode(sha256(convert_to(current_setting('essai.code'), 'UTF8')), 'hex'), true);
select throws_ok(
  $$select public.relier_appareil(current_setting('essai.empreinte'), 'aaaaaaaa-0000-0000-0000-0000000000a3',
    null, '{enfantA1}')$$,
  '22023', null, 'un code non consommé ne rattache rien');
select public.consommer_invitation(current_setting('essai.empreinte'));

select throws_ok(
  $$select public.relier_appareil(current_setting('essai.empreinte'), 'aaaaaaaa-0000-0000-0000-0000000000a3',
    null, '{enfantA1,x}')$$,
  '23514', null, 'un identifiant d''enfant mal formé est refusé');
select throws_ok(
  $$select public.relier_appareil(current_setting('essai.empreinte'), 'aaaaaaaa-0000-0000-0000-0000000000a3',
    null, '{}')$$,
  '22023', null, 'il faut au moins un enfant');
select results_eq(
  $$select count(*)::int from public.appareil_enfants where appareil_id = 'da000000-0000-0000-0000-000000000001'$$,
  $$values (2)$$, 'un refus ne retire rien à l''ancienne tablette');

select set_config('essai.appareil', public.relier_appareil(current_setting('essai.empreinte'),
  'aaaaaaaa-0000-0000-0000-0000000000a3', 'Tablette du salon', '{enfantA1,enfantA3}')::text, true);
select results_eq(
  $$select famille_id, compte_id, nom, relie_par from public.appareils
    where id = current_setting('essai.appareil')::uuid$$,
  $$values ('fa000000-0000-0000-0000-000000000000'::uuid, 'aaaaaaaa-0000-0000-0000-0000000000a3'::uuid,
    'Tablette du salon', 'aaaaaaaa-0000-0000-0000-000000000001'::uuid)$$,
  'la tablette est rattachée à la famille du code, au nom du parent qui l''a créé');
select results_eq(
  $$select enfant_gid from public.appareil_enfants where appareil_id = current_setting('essai.appareil')::uuid
    order by 1$$,
  $$values ('enfantA1'), ('enfantA3')$$, 'elle a ses deux enfants');
select results_eq(
  $$select enfant_gid from public.appareil_enfants where appareil_id = 'da000000-0000-0000-0000-000000000001'$$,
  $$values ('enfantA2')$$, 'l''ancienne ne perd que l''enfant repris');
select results_eq(
  $$select enfant_gid from public.appareil_enfants where appareil_id = 'db000000-0000-0000-0000-000000000001'$$,
  $$values ('enfantA1')$$, 'l''autre famille n''est pas touchée');

select * from finish();
rollback;
