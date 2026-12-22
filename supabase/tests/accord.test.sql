-- L'accord des parents et son retrait. Données fabriquées.
-- Famille fa… : propriétaire …01, second parent …02, tablette …a1, aucun accord au départ. Famille fb… : propriétaire
-- …b1, tablette …b2, accord donné. cccccccc… : un compte sans famille.
begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

insert into auth.users (id, email) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'proprietaire-a@example.test'),
  ('aaaaaaaa-0000-0000-0000-000000000002', 'parent-a@example.test'),
  ('aaaaaaaa-0000-0000-0000-0000000000a1', 'tablette-a1@example.test'),
  ('bbbbbbbb-0000-0000-0000-0000000000b1', 'proprietaire-b@example.test'),
  ('bbbbbbbb-0000-0000-0000-0000000000b2', 'tablette-b2@example.test'),
  ('cccccccc-0000-0000-0000-000000000001', 'sans-famille@example.test');
insert into public.familles (id) values ('fa000000-0000-0000-0000-000000000000');
insert into public.familles (id, consentement_version, consentement_le, consentement_par) values
  ('fb000000-0000-0000-0000-000000000000', '1', now(), 'bbbbbbbb-0000-0000-0000-0000000000b1');
insert into public.parents (famille_id, compte_id, role) values
  ('fa000000-0000-0000-0000-000000000000', 'aaaaaaaa-0000-0000-0000-000000000001', 'proprietaire'),
  ('fa000000-0000-0000-0000-000000000000', 'aaaaaaaa-0000-0000-0000-000000000002', 'parent'),
  ('fb000000-0000-0000-0000-000000000000', 'bbbbbbbb-0000-0000-0000-0000000000b1', 'proprietaire');
insert into public.appareils (id, famille_id, compte_id, relie_par) values
  ('db000000-0000-0000-0000-000000000001', 'fb000000-0000-0000-0000-000000000000',
   'bbbbbbbb-0000-0000-0000-0000000000b2', 'bbbbbbbb-0000-0000-0000-0000000000b1');
insert into public.appareil_enfants (appareil_id, famille_id, enfant_gid) values
  ('db000000-0000-0000-0000-000000000001', 'fb000000-0000-0000-0000-000000000000', 'enfantB1');

select throws_ok(
  $$insert into public.familles (consentement_version) values ('1')$$,
  '23514', null, 'un accord a toujours une version, une date et un auteur');

-- Sans accord, aucune tablette ne peut être reliée : rien ne peut donc être envoyé.
set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
select throws_ok($$select public.donner_accord('v1')$$, '42501', null, 'sans connexion : pas d''accord');
select throws_ok($$select public.demander_retrait()$$, '42501', null, 'sans connexion : pas de retrait');
reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"aaaaaaaa-0000-0000-0000-000000000001","role":"authenticated"}';
select throws_ok($$select public.creer_code()$$, '42501', null, 'sans accord : pas de code');
select throws_ok($$select public.demander_retrait()$$, '42501', null, 'sans accord : rien à retirer');
set local request.jwt.claims = '{"sub":"cccccccc-0000-0000-0000-000000000001","role":"authenticated"}';
select throws_ok($$select public.donner_accord('v1')$$, '42501', null, 'sans famille : pas d''accord');
set local request.jwt.claims = '{"sub":"bbbbbbbb-0000-0000-0000-0000000000b2","role":"authenticated"}';
select throws_ok($$select public.donner_accord('v1')$$, '42501', null, 'une tablette ne donne pas d''accord');
select throws_ok($$select public.demander_retrait()$$, '42501', null, 'une tablette ne demande pas de retrait');

-- Un seul accord par famille suffit : ici, celui du second parent.
set local request.jwt.claims = '{"sub":"aaaaaaaa-0000-0000-0000-000000000002","role":"authenticated"}';
select throws_ok($$select public.donner_accord('')$$, '23514', null, 'la version du texte est obligatoire');
select lives_ok($$select public.donner_accord('v1')$$, 'le second parent donne l''accord de la famille');
select results_eq(
  $$select consentement_version, consentement_le = now(), consentement_par, retrait_demande_le from public.familles$$,
  $$values ('v1', true, 'aaaaaaaa-0000-0000-0000-000000000002'::uuid, null::timestamptz)$$,
  'la version, la date et le parent sont gardés');
set local request.jwt.claims = '{"sub":"aaaaaaaa-0000-0000-0000-000000000001","role":"authenticated"}';
select lives_ok($$select public.donner_accord('v1')$$, 'le même accord redonné');
select results_eq(
  $$select consentement_par from public.familles$$,
  $$values ('aaaaaaaa-0000-0000-0000-000000000002'::uuid)$$, 'ne remplace pas le premier');
select lives_ok($$select public.donner_accord('v2')$$, 'une nouvelle version du texte');
select results_eq(
  $$select consentement_version, consentement_par from public.familles$$,
  $$values ('v2', 'aaaaaaaa-0000-0000-0000-000000000001'::uuid)$$, 'demande un nouvel accord');
select lives_ok($$select public.creer_code()$$, 'avec l''accord : un code');

-- Une tablette reliée et sa copie, puis le retrait demandé par l'un des parents.
reset role;
insert into public.appareils (id, famille_id, compte_id, relie_par) values
  ('da000000-0000-0000-0000-000000000001', 'fa000000-0000-0000-0000-000000000000',
   'aaaaaaaa-0000-0000-0000-0000000000a1', 'aaaaaaaa-0000-0000-0000-000000000001');
insert into public.appareil_enfants (appareil_id, famille_id, enfant_gid) values
  ('da000000-0000-0000-0000-000000000001', 'fa000000-0000-0000-0000-000000000000', 'enfantA1');
set local role authenticated;
set local request.jwt.claims = '{"sub":"aaaaaaaa-0000-0000-0000-0000000000a1","role":"authenticated"}';
select lives_ok(
  $$insert into public.copies (famille_id, enfant_gid, contenu, version_format, appareil_id)
    values ('fa000000-0000-0000-0000-000000000000', 'enfantA1', '{"v":1}', 3,
      'da000000-0000-0000-0000-000000000001')$$, 'la tablette envoie sa copie');
set local request.jwt.claims = '{"sub":"aaaaaaaa-0000-0000-0000-000000000002","role":"authenticated"}';
select lives_ok($$select public.demander_retrait()$$, 'un parent demande le retrait');
select results_eq(
  $$select retrait_demande_le = now(), consentement_version from public.familles$$,
  $$values (true, 'v2')$$, 'la demande est datée, l''accord passé reste connu');
select is_empty($$select 1 from public.appareils where retire_le is null$$, 'toutes ses tablettes sont retirées');
select throws_ok($$select public.creer_code()$$, '42501', null, 'plus de code après le retrait');
set local request.jwt.claims = '{"sub":"aaaaaaaa-0000-0000-0000-0000000000a1","role":"authenticated"}';
select is_empty(
  $$update public.copies set contenu = '{"v":2}' returning 1$$, 'la tablette ne peut plus rien envoyer');
reset role;
select is_empty(
  $$select 1 from public.invitations where famille_id = 'fa000000-0000-0000-0000-000000000000'$$,
  'les codes en cours ne valent plus rien');
select results_eq(
  $$select count(*)::int from public.appareils where retire_le is null$$, $$values (1)$$,
  'l''autre famille garde sa tablette');

-- Changer encore d'avis.
set local role authenticated;
set local request.jwt.claims = '{"sub":"aaaaaaaa-0000-0000-0000-000000000001","role":"authenticated"}';
select lives_ok($$select public.donner_accord('v2')$$, 'l''accord peut être redonné');
select results_eq(
  $$select retrait_demande_le, consentement_par from public.familles$$,
  $$values (null::timestamptz, 'aaaaaaaa-0000-0000-0000-000000000001'::uuid)$$, 'la demande de retrait est levée');
select lives_ok($$select public.creer_code()$$, 'il faut alors relier la tablette avec un nouveau code');

select * from finish();
rollback;
