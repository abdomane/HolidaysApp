-- Supprimer son compte, retirer un parent (migration 14). Données fabriquées.
-- Famille A : propriétaire …a1, parents …a2 et …a3, tablette …af. Famille B : propriétaire …b1. Famille C : propriétaire
-- …c1, qui attend d'entrer dans la grande famille de A avec un code de …a2. …d1 : propriétaire D et administrateur.
begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

insert into auth.users (id, email, email_confirmed_at) values
  ('aaaaaaaa-0000-0000-0000-0000000000a1', 'a1@example.test', now()),
  ('aaaaaaaa-0000-0000-0000-0000000000a2', 'a2@example.test', now()),
  ('aaaaaaaa-0000-0000-0000-0000000000a3', 'a3@example.test', now()),
  ('aaaaaaaa-0000-0000-0000-0000000000af', 'tablette@example.test', now()),
  ('bbbbbbbb-0000-0000-0000-0000000000b1', 'b1@example.test', now()),
  ('cccccccc-0000-0000-0000-0000000000c1', 'c1@example.test', now()),
  ('dddddddd-0000-0000-0000-0000000000d1', 'd1@example.test', now());
insert into public.familles (id, consentement_version, consentement_le, consentement_par) values
  ('fa000000-0000-0000-0000-000000000000', '1', now(), 'aaaaaaaa-0000-0000-0000-0000000000a1'),
  ('fb000000-0000-0000-0000-000000000000', '1', now(), 'bbbbbbbb-0000-0000-0000-0000000000b1'),
  ('fc000000-0000-0000-0000-000000000000', '1', now(), 'cccccccc-0000-0000-0000-0000000000c1'),
  ('fd000000-0000-0000-0000-000000000000', '1', now(), 'dddddddd-0000-0000-0000-0000000000d1');
insert into public.parents (famille_id, compte_id, role) values
  ('fa000000-0000-0000-0000-000000000000', 'aaaaaaaa-0000-0000-0000-0000000000a1', 'proprietaire'),
  ('fa000000-0000-0000-0000-000000000000', 'aaaaaaaa-0000-0000-0000-0000000000a2', 'parent'),
  ('fa000000-0000-0000-0000-000000000000', 'aaaaaaaa-0000-0000-0000-0000000000a3', 'parent'),
  ('fb000000-0000-0000-0000-000000000000', 'bbbbbbbb-0000-0000-0000-0000000000b1', 'proprietaire'),
  ('fc000000-0000-0000-0000-000000000000', 'cccccccc-0000-0000-0000-0000000000c1', 'proprietaire'),
  ('fd000000-0000-0000-0000-000000000000', 'dddddddd-0000-0000-0000-0000000000d1', 'proprietaire');
insert into private.administrateurs (compte_id) values ('dddddddd-0000-0000-0000-0000000000d1');
insert into public.appareils (id, famille_id, compte_id, relie_par) values
  ('da000000-0000-0000-0000-000000000000', 'fa000000-0000-0000-0000-000000000000',
   'aaaaaaaa-0000-0000-0000-0000000000af', 'aaaaaaaa-0000-0000-0000-0000000000a1');
insert into public.copies (famille_id, enfant_gid, contenu, version_format, appareil_id) values
  ('fa000000-0000-0000-0000-000000000000', 'enfantA1', '{"v":1}', 3, 'da000000-0000-0000-0000-000000000000');
insert into public.participants (famille_id, enfant_gid, contenu) values
  ('fa000000-0000-0000-0000-000000000000', 'enfantA1', '{"p": {"n": "Enfant A"}}'),
  ('fb000000-0000-0000-0000-000000000000', 'enfantB1', '{"p": {"n": "Enfant B"}}');
insert into public.malus_notes (famille_id, enfant_gid, id, contenu, u) values
  ('fa000000-0000-0000-0000-000000000000', 'enfantA1', 'malusA1', '{"v": 1}', 1);
insert into public.defis (id, famille_id, contenu, u) values
  ('defiA1', 'fa000000-0000-0000-0000-000000000000', '{"k": ["enfantA1"]}', 1);

create function pg_temp.etre(p_id text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', p_id, 'role', 'authenticated')::text, true)
$$;
\set a1 '''aaaaaaaa-0000-0000-0000-0000000000a1'''
\set a2 '''aaaaaaaa-0000-0000-0000-0000000000a2'''
\set a3 '''aaaaaaaa-0000-0000-0000-0000000000a3'''
\set af '''aaaaaaaa-0000-0000-0000-0000000000af'''
\set b1 '''bbbbbbbb-0000-0000-0000-0000000000b1'''
\set c1 '''cccccccc-0000-0000-0000-0000000000c1'''
\set d1 '''dddddddd-0000-0000-0000-0000000000d1'''
\set fa '''fa000000-0000-0000-0000-000000000000'''
\set fc '''fc000000-0000-0000-0000-000000000000'''

-- Qui peut appeler quoi.
set local role anon;
select throws_ok($$select public.mes_parents()$$, '42501', null, 'sans compte : pas de liste');
select throws_ok($$select public.retirer_parent(null)$$, '42501', null, 'sans compte : pas de retrait');
select throws_ok($$select public.supprimer_mon_compte()$$, '42501', null, 'sans compte : rien à supprimer');
set local role authenticated;
select pg_temp.etre(:af);
select throws_ok($$select public.mes_parents()$$, '42501', null, 'une tablette ne lit pas les parents');
select throws_ok($$select public.supprimer_mon_compte()$$, '42501', null, 'une tablette ne supprime rien');

-- Ce que chacun voit.
select pg_temp.etre(:a1);
select is(public.mes_parents() -> 'proprietaire', 'true'::jsonb, 'le propriétaire se reconnaît');
select is(public.mes_parents() -> 'autres', '2'::jsonb, 'deux autres parents');
select is((select array_agg(p ->> 'email') from jsonb_array_elements(public.mes_parents() -> 'parents') p),
  array['a2@example.test', 'a3@example.test'], 'le propriétaire voit leurs adresses');
select pg_temp.etre(:a2);
select is(public.mes_parents() - 'administrateur', '{"proprietaire": false, "autres": 2, "parents": []}'::jsonb,
  'un autre parent ne voit aucune adresse');
select throws_ok($$select public.retirer_parent('aaaaaaaa-0000-0000-0000-0000000000a3')$$, '42501', null,
  'un autre parent ne retire personne');

-- …a2 invite la famille C dans la grande famille, puis relie une tablette.
select set_config('essai.code', public.creer_code_grande_famille(null, 'Amis', 'Les A'), true);
select lives_ok($$select public.creer_code()$$, 'un code de tablette en cours');
select pg_temp.etre(:c1);
select lives_ok($$select public.demander_grande_famille(current_setting('essai.code'), 'Les C')$$, 'C demande à entrer');

-- Retirer un parent.
select pg_temp.etre(:b1);
select throws_ok($$select public.retirer_parent('aaaaaaaa-0000-0000-0000-0000000000a2')$$, '22023', null,
  'pas le parent d''une autre famille');
select pg_temp.etre(:a1);
select throws_ok($$select public.retirer_parent('aaaaaaaa-0000-0000-0000-0000000000a1')$$, '22023', null,
  'le propriétaire ne se retire pas lui-même');
select lives_ok($$select public.retirer_parent('aaaaaaaa-0000-0000-0000-0000000000a2')$$, 'il retire …a2');
select throws_ok($$select public.retirer_parent('aaaaaaaa-0000-0000-0000-0000000000a2')$$, '22023', null,
  'une deuxième fois : introuvable');
select pg_temp.etre(:a2);
select is_empty($$select 1 from public.copies$$, 'le parent retiré ne voit plus aucun enfant');
select throws_ok($$select public.mes_parents()$$, '42501', null, 'ni la famille');
reset role;
select is((select count(*) from auth.users where id = :a2), 1::bigint, 'son compte reste');
select is((select count(*) from public.codes_grande_famille where cree_par = :a2), 0::bigint, 'ses codes sont morts');
select is((select count(*) from public.invitations where cree_par = :a2), 0::bigint, 'ses codes de tablette aussi');
select is((select count(*) from public.grande_famille_membres where famille_id = :fc), 0::bigint,
  'la demande qu''il était seul à pouvoir accepter ne reste pas bloquée');
select is((select count(*) from public.grande_famille_membres where famille_id = :fa), 1::bigint,
  'la famille reste dans sa grande famille');

-- Un parent non propriétaire supprime son compte : la famille ne perd rien d'autre.
set local role authenticated;
select pg_temp.etre(:a3);
select lives_ok($$select public.supprimer_mon_compte()$$, 'un parent supprime son compte');
reset role;
select is((select count(*) from auth.users where id = :a3), 0::bigint, 'le compte n''existe plus');
select is((select count(*) from public.copies where famille_id = :fa), 1::bigint, 'l''enfant est toujours en ligne');
select is((select count(*) from auth.users where id = :af), 1::bigint, 'la tablette reste reliée');

-- L'administrateur est refusé, et rien ne change.
set local role authenticated;
select pg_temp.etre(:d1);
select throws_ok($$select public.supprimer_mon_compte()$$, '23514', 'administrateur', 'l''administrateur est refusé');

-- Le propriétaire : toute sa famille part, et seulement la sienne.
select pg_temp.etre(:a1);
select lives_ok($$select public.supprimer_mon_compte()$$, 'le propriétaire supprime son compte');
select lives_ok('set constraints all immediate', 'la règle « un propriétaire par famille » reste satisfaite');
reset role;
select is((select count(*) from auth.users where id in (:a1, :af)), 0::bigint, 'son compte et celui de la tablette');
select is((select count(*) from public.familles where id = :fa), 0::bigint, 'la famille');
select is((select count(*) from public.copies where famille_id = :fa), 0::bigint, 'les copies');
select is((select count(*) from public.participants where famille_id = :fa), 0::bigint, 'les scores partagés');
select is((select count(*) from public.malus_notes where famille_id = :fa), 0::bigint, 'les malus');
select is((select count(*) from public.defis where famille_id = :fa), 0::bigint, 'les défis');
select is((select count(*) from public.grandes_familles), 0::bigint, 'sa grande famille, devenue vide');
select is((select count(*) from public.familles), 3::bigint, 'les autres familles restent');
select is((select count(*) from public.participants), 1::bigint, 'et leurs enfants aussi');

select * from finish();
rollback;
