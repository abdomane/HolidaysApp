-- La connexion en deux étapes de la page de l'administrateur (migration 18). Données fabriquées.
-- …a1 : administrateur et propriétaire de la famille A. …b1 : propriétaire de la famille B, parent ordinaire.
begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

insert into auth.users (id, email, email_confirmed_at) values
  ('aaaaaaaa-0000-0000-0000-0000000000a1', 'administrateur@example.test', now()),
  ('bbbbbbbb-0000-0000-0000-0000000000b1', 'parent@example.test', now());
insert into private.administrateurs (compte_id) values ('aaaaaaaa-0000-0000-0000-0000000000a1');
insert into public.familles (id, consentement_version, consentement_le, consentement_par) values
  ('fa000000-0000-0000-0000-000000000000', '1', now(), 'aaaaaaaa-0000-0000-0000-0000000000a1'),
  ('fb000000-0000-0000-0000-000000000000', '1', now(), 'bbbbbbbb-0000-0000-0000-0000000000b1');
insert into public.parents (famille_id, compte_id, role) values
  ('fa000000-0000-0000-0000-000000000000', 'aaaaaaaa-0000-0000-0000-0000000000a1', 'proprietaire'),
  ('fb000000-0000-0000-0000-000000000000', 'bbbbbbbb-0000-0000-0000-0000000000b1', 'proprietaire');
insert into public.decors
  (id, nom_fr, nom_ar, phrase_fr, phrase_ar, debut, fin, couleur_haut, couleur_bas, dessins) values
  ('ete', 'Été', 'الصيف', 'Bel été !', 'صيف سعيد!', '2027-07-01', '2027-08-31', '#B4530A', '#93400A',
   '{soleil,flower,tree}');

-- p_aal null : un jeton sans niveau. Il vaut « mot de passe seul ».
create function pg_temp.etre(p_id text, p_aal text) returns void language sql as $$
  select set_config('request.jwt.claims', jsonb_strip_nulls(jsonb_build_object(
    'sub', p_id, 'role', 'authenticated', 'aal', p_aal))::text, true)
$$;
\set admin '''aaaaaaaa-0000-0000-0000-0000000000a1'''
\set parent '''bbbbbbbb-0000-0000-0000-0000000000b1'''

-- Tout ce que la page lit et écrit, refusé.
create function pg_temp.refuse(p_qui text) returns setof text language plpgsql as $$
begin
  return next is_empty('select 1 from public.decors', p_qui || ' : ne lit pas les décors');
  return next is_empty($q$update public.decors set nom_fr = 'x' returning 1$q$, p_qui || ' : ne les change pas');
  return next is_empty('delete from public.decors returning 1', p_qui || ' : ne les efface pas');
  return next throws_ok($q$insert into public.decors
    (id, nom_fr, nom_ar, phrase_fr, phrase_ar, debut, fin, couleur_haut, couleur_bas, dessins)
    values ('x1', 'x', 'x', 'x', 'x', '2027-01-01', '2027-01-02', '#000000', '#000000', '{a,b,c}')$q$,
    '42501', null, p_qui || ' : n''en ajoute pas');
  return next throws_ok('select public.suivi_effacement()', '42501', null, p_qui || ' : pas de suivi de l''effacement');
  return next throws_ok('select public.suivi_erreurs()', '42501', null, p_qui || ' : pas d''erreurs techniques');
end
$$;

set local role authenticated;
select pg_temp.etre(:admin, 'aal1');
select pg_temp.refuse('administrateur, mot de passe seul');
select pg_temp.etre(:admin, null);
select pg_temp.refuse('administrateur, jeton sans niveau');
select pg_temp.etre(:parent, 'aal2');
select pg_temp.refuse('parent, même avec un code');

-- Avec le code, tout passe.
select pg_temp.etre(:admin, 'aal2');
select isnt_empty('select 1 from public.decors', 'avec le code : il lit les décors');
select isnt_empty($$update public.decors set nom_fr = 'Grand été' returning 1$$, 'il les change');
select lives_ok($$insert into public.decors
  (id, nom_fr, nom_ar, phrase_fr, phrase_ar, debut, fin, couleur_haut, couleur_bas, dessins)
  values ('x1', 'x', 'x', 'x', 'x', '2027-01-01', '2027-01-02', '#000000', '#000000', '{a,b,c}')$$, 'il en ajoute');
select isnt_empty($$delete from public.decors where id = 'x1' returning 1$$, 'il en efface');
select lives_ok('select public.suivi_effacement()', 'il lit le suivi de l''effacement');
select lives_ok('select public.suivi_erreurs()', 'il lit les erreurs techniques');

-- Au mot de passe seul, il reste un parent comme les autres, et son compte reste protégé.
select pg_temp.etre(:admin, 'aal1');
select ok(public.je_suis_administrateur(), 'la page peut lui demander son code : il est reconnu');
select is(public.mes_parents() -> 'administrateur', 'true', 'son téléphone le reconnaît encore');
select isnt_empty('select 1 from public.familles', 'son téléphone lit sa famille sans code');
select lives_ok($$select public.creer_code()$$, 'et relie une tablette');
select throws_ok($$select public.creer_invitation_parent('nouvelle')$$, '42501', null,
  'mais n''invite plus de nouvelle famille : ce geste est sur la page (migration 19)');
select throws_ok('select public.supprimer_mon_compte()', '23514', 'administrateur',
  'mot de passe seul : le compte administrateur ne se supprime pas');
select pg_temp.etre(:admin, 'aal2');
select throws_ok('select public.supprimer_mon_compte()', '23514', 'administrateur', 'avec le code non plus');

-- Un parent ordinaire ne voit aucun changement.
select pg_temp.etre(:parent, 'aal1');
select ok(not public.je_suis_administrateur(), 'un parent n''est pas administrateur');
select isnt_empty('select 1 from public.familles', 'il lit sa famille');
select lives_ok('select public.mes_parents()', 'il lit son compte');
select lives_ok('select public.supprimer_mon_compte()', 'et peut le supprimer');

-- Les tablettes lisent les décors comme avant.
reset role;
set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
select is(public.decors_publies() #>> '{decors,0,nom_fr}', 'Grand été', 'sans compte : les décors publiés');
select throws_ok('select private.administrateur_confirme()', '42501', null, 'la règle ne s''appelle pas sans compte');

-- Aucune porte oubliée : ce qui se contente du compte est connu, une fonction après l'autre.
reset role;
select is(
  (select array_agg(p.proname::text order by p.proname::text collate "C") from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname in ('public', 'private') and p.prosrc like '%est\_administrateur()%'),
  array['administrateur_confirme', 'je_suis_administrateur', 'mes_parents', 'supprimer_mon_compte'],
  'les seules fonctions qui se contentent du compte');
select is_empty(
  $$select policyname from pg_policies
    where coalesce(qual, '') || coalesce(with_check, '') like '%est\_administrateur()%'$$,
  'aucune règle de table ne s''en contente');

select * from finish();
rollback;
