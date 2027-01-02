-- Inviter une famille depuis la page de l'administrateur (migration 19). Données fabriquées.
-- …a1 : administrateur et propriétaire de la famille A. …b1 : propriétaire de la famille B. …af : une tablette.
-- …c1 : compte confirmé sans famille. …c2 : jamais confirmé, laissé par un envoi interrompu. …d1 à …d3 : invités.
begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

insert into auth.users (id, email, email_confirmed_at) values
  ('aaaaaaaa-0000-0000-0000-0000000000a1', 'administrateur@example.test', now()),
  ('aaaaaaaa-0000-0000-0000-0000000000af', 'tablette@example.test', now()),
  ('bbbbbbbb-0000-0000-0000-0000000000b1', 'b1@example.test', now()),
  ('cccccccc-0000-0000-0000-0000000000c1', 'c1@example.test', now()),
  ('cccccccc-0000-0000-0000-0000000000c2', 'c2@example.test', null),
  ('cccccccc-0000-0000-0000-0000000000c3', 'c3@example.test', null),
  ('dddddddd-0000-0000-0000-0000000000d1', 'd1@example.test', null),
  ('dddddddd-0000-0000-0000-0000000000d2', 'd2@example.test', null),
  ('dddddddd-0000-0000-0000-0000000000d3', 'd3@example.test', null);
insert into public.familles (id, consentement_version, consentement_le, consentement_par) values
  ('fa000000-0000-0000-0000-000000000000', '1', now(), 'aaaaaaaa-0000-0000-0000-0000000000a1'),
  ('fb000000-0000-0000-0000-000000000000', '1', now(), 'bbbbbbbb-0000-0000-0000-0000000000b1');
insert into public.parents (famille_id, compte_id, role) values
  ('fa000000-0000-0000-0000-000000000000', 'aaaaaaaa-0000-0000-0000-0000000000a1', 'proprietaire'),
  ('fb000000-0000-0000-0000-000000000000', 'bbbbbbbb-0000-0000-0000-0000000000b1', 'proprietaire');
insert into public.appareils (id, famille_id, compte_id, relie_par) values
  ('da000000-0000-0000-0000-000000000000', 'fa000000-0000-0000-0000-000000000000',
   'aaaaaaaa-0000-0000-0000-0000000000af', 'aaaaaaaa-0000-0000-0000-0000000000a1');
insert into private.administrateurs (compte_id) values ('aaaaaaaa-0000-0000-0000-0000000000a1');

create function pg_temp.etre(p_id text, p_aal text) returns void language sql as $$
  select set_config('request.jwt.claims', jsonb_strip_nulls(jsonb_build_object(
    'sub', p_id, 'role', 'authenticated', 'aal', p_aal))::text, true)
$$;
-- L'envoi interrompu date de plus de 5 minutes : la suite n'attend plus.
create function pg_temp.plus_tard() returns void language sql security definer as $$
  update public.invitations_parents set utilisee_le = utilisee_le - interval '6 minutes' where genre = 'nouvelle'
$$;
create function pg_temp.en_attente() returns integer language sql as $$
  select jsonb_array_length(public.familles_invitees() -> 'invitations')
$$;
\set admin '''aaaaaaaa-0000-0000-0000-0000000000a1'''
\set parent '''bbbbbbbb-0000-0000-0000-0000000000b1'''
\set d1 '''dddddddd-0000-0000-0000-0000000000d1'''
\set d2 '''dddddddd-0000-0000-0000-0000000000d2'''

-- Les quatre gestes, refusés à qui n'est pas l'administrateur avec un code vérifié.
create function pg_temp.refuse(p_qui text) returns setof text language plpgsql as $$
declare
  geste text;
begin
  foreach geste in array array['familles_invitees()', 'preparer_famille_invitee(''x@example.test'')',
    'preparer_renvoi_famille(gen_random_uuid())', 'annuler_famille_invitee(gen_random_uuid())'] loop
    return next throws_ok('select public.' || geste, '42501', null, p_qui || ' : ' || geste || ' refusé');
  end loop;
end
$$;
set local role anon;
select pg_temp.refuse('sans compte');
set local role authenticated;
select pg_temp.etre(:admin, 'aal1');
select pg_temp.refuse('administrateur, mot de passe seul');
select pg_temp.etre(:admin, null);
select pg_temp.refuse('administrateur, jeton sans niveau');
select pg_temp.etre(:parent, 'aal2');
select pg_temp.refuse('parent, même avec un code');
set local role service_role;
select throws_ok('select public.familles_invitees()', '42501', null, 'la clé du serveur seule ne suffit pas');

-- « Inviter une nouvelle famille » quitte le téléphone ; « inviter l'autre parent » reste.
set local role authenticated;
select pg_temp.etre(:admin, 'aal1');
select throws_ok($$select public.creer_invitation_parent('nouvelle')$$, '42501', null,
  'téléphone : pas de code pour une nouvelle famille');
select is(public.mes_invitations() -> 'nouvelle', 'false', 'son bouton se cache, même dans l''ancienne version');
select is(public.mes_invitations() -> 'rejoindre', 'true', 'l''autre parent s''invite toujours');
select lives_ok($$select public.creer_invitation_parent('rejoindre')$$, 'et son code se crée');

-- Les adresses refusées.
select pg_temp.etre(:admin, 'aal2');
select throws_ok(format('select public.preparer_famille_invitee(%L)', a), '22023', 'adresse refusée',
  'adresse refusée : ' || coalesce(left(a, 30), 'vide'))
from unnest(array[null, '', 'x', 'x@y', 'a b@example.test', '<x>@example.test', 'x@tablettes.invalid',
  repeat('x', 250) || '@example.test']) a;
select throws_ok(format('select public.preparer_famille_invitee(%L)', a), '23514', 'adresse connue',
  'compte existant : ' || a)
from unnest(array['B1@example.test', 'tablette@example.test', 'c1@example.test', 'administrateur@example.test']) a;
select is(public.familles_invitees() -> 'envois', '10', 'un refus ne compte pas comme un envoi');

-- Une invitation : réservée, puis rattachée par le serveur à une famille vide.
select public.preparer_famille_invitee(' D1@Example.test ') as inv \gset
select is(pg_temp.en_attente(), 0, 'pendant l''envoi : pas encore dans la liste');
select is(public.familles_invitees() -> 'places', '7', 'la place est déjà réservée');
select throws_ok($$select public.preparer_famille_invitee('d2@example.test')$$, '23514', 'envoi en cours',
  'double appui : un envoi à la fois');
set local role service_role;
select public.rattacher_invite('nouvelle', :'inv', :d1);
set local role authenticated;
select is(public.familles_invitees() #>> '{invitations,0,email}', 'd1@example.test', 'l''adresse est en attente');
select is(public.familles_invitees() -> 'places', '7', 'la famille a pris la place réservée');
select throws_ok($$select public.preparer_famille_invitee('d1@example.test')$$, '23514', 'déjà invitée',
  'la même adresse, deux fois');
select is((select count(*)::integer from public.familles where consentement_le is null), 0,
  'l''administrateur ne lit pas la nouvelle famille');
reset role;
select is((select p.role || ' ' || (f.consentement_le is null)::text || ' ' || private.donnees_en_ligne(f.id)
  from public.parents p join public.familles f on f.id = p.famille_id where p.compte_id = :d1),
  'proprietaire true 0', 'propriétaire d''une famille vide, sans accord');
select throws_ok(format('select public.rattacher_invite(%L, %L, %L)', 'nouvelle', :'inv', :d2), '22023', null,
  'une invitation ne sert pas pour un deuxième compte');

-- Renvoyer.
set local role authenticated;
select throws_ok(format('select public.preparer_renvoi_famille(%L)', :'inv'), '23514', 'trop tôt',
  'pas deux messages en moins de 5 minutes');
select throws_ok('select public.preparer_renvoi_famille(gen_random_uuid())', '23514', 'invitation introuvable',
  'renvoi d''une invitation inconnue');
select pg_temp.plus_tard();
select is(public.preparer_renvoi_famille(:'inv'), 'd1@example.test', 'le renvoi donne l''adresse au serveur');
select pg_temp.plus_tard();
select public.preparer_renvoi_famille(:'inv');
select pg_temp.plus_tard();
select public.preparer_renvoi_famille(:'inv');
select pg_temp.plus_tard();
select public.preparer_renvoi_famille(:'inv');
select pg_temp.plus_tard();
select throws_ok(format('select public.preparer_renvoi_famille(%L)', :'inv'), '23514', 'trop de renvois',
  'cinq envois au plus par invitation');
select is(public.familles_invitees() -> 'envois', '5', 'chaque envoi compte dans la journée');

-- Annuler : tout ce que l'invitation a créé disparaît, et rien d'autre.
select public.annuler_famille_invitee(:'inv');
select is(pg_temp.en_attente(), 0, 'annulée : plus dans la liste');
reset role;
set constraints all immediate;
set constraints all deferred;
select is((select count(*)::integer from auth.users where id = :d1), 0, 'son compte est supprimé');
select is((select count(*)::integer from public.familles), 2, 'sa famille vide aussi, pas les autres');
set local role authenticated;
select is(public.familles_invitees() -> 'envois', '5', 'annuler ne rend pas les envois');
select throws_ok(format('select public.annuler_famille_invitee(%L)', :'inv'), '23514', 'invitation introuvable',
  'une seule fois');

-- Un envoi raté ou interrompu ne bloque rien.
select public.preparer_famille_invitee('nouvelle@example.test') as rate \gset
select lives_ok(format('select public.annuler_famille_invitee(%L)', :'rate'), 'le serveur rend la place');
select public.preparer_famille_invitee('nouvelle@example.test');
select pg_temp.plus_tard();
select public.preparer_famille_invitee('c2@example.test') as reprise \gset
select ok(:'reprise' <> '', 'interrompu : la suite passe, et le compte abandonné ressert');
select lives_ok(format('select public.annuler_famille_invitee(%L)', :'reprise'), 'rendu');

-- Une personne que l'autre parent d'une famille attend n'est pas prise.
reset role;
insert into public.invitations_parents (genre, famille_id, empreinte_code, cree_par, utilisee_le, compte_id) values
  ('rejoindre', 'fb000000-0000-0000-0000-000000000000', repeat('0', 64), 'bbbbbbbb-0000-0000-0000-0000000000b1', now(),
   'cccccccc-0000-0000-0000-0000000000c3');
set local role authenticated;
select throws_ok($$select public.preparer_famille_invitee('c3@example.test')$$, '23514', 'adresse connue',
  'attendue dans une famille existante : refusée');
reset role;
select id as rejoindre from public.invitations_parents where compte_id = 'cccccccc-0000-0000-0000-0000000000c3' \gset
set local role authenticated;
select throws_ok(format('select public.annuler_famille_invitee(%L)', :'rejoindre'), '23514', 'invitation introuvable',
  'l''administrateur n''annule pas l''invitation d''une famille');

-- Ce que « Annuler » ne supprime jamais.
reset role;
delete from private.envois_famille;
set local role authenticated;
select public.preparer_famille_invitee('d2@example.test') as inv \gset
set local role service_role;
select public.rattacher_invite('nouvelle', :'inv', :d2);
reset role;
select famille_id as fam from public.parents where compte_id = :d2 \gset
create function pg_temp.garde(p_inv uuid, p_raison text, p_cas text) returns setof text language plpgsql as $$
begin
  return next throws_ok(format('select public.annuler_famille_invitee(%L)', p_inv), '23514', p_raison, p_cas);
end
$$;
update public.familles set consentement_version = '1', consentement_le = now(), consentement_par = :d2 where id = :'fam';
set local role authenticated;
select pg_temp.garde(:'inv', 'famille utilisée', 'famille avec un accord : gardée');
reset role;
update public.familles set consentement_version = null, consentement_le = null, consentement_par = null where id = :'fam';
insert into public.invitations (famille_id, empreinte_code, cree_par) values (:'fam', repeat('1', 64), :d2);
set local role authenticated;
select pg_temp.garde(:'inv', 'famille utilisée', 'famille avec des données : gardée');
reset role;
delete from public.invitations where famille_id = :'fam';
insert into public.parents (famille_id, compte_id, role) values (:'fam', 'cccccccc-0000-0000-0000-0000000000c1', 'parent');
set local role authenticated;
select pg_temp.garde(:'inv', 'famille utilisée', 'famille avec un autre parent : gardée');
reset role;
delete from public.parents where compte_id = 'cccccccc-0000-0000-0000-0000000000c1';
update auth.users set email_confirmed_at = now() where id = :d2;
set local role authenticated;
select pg_temp.garde(:'inv', 'déjà acceptée', 'compte confirmé : gardé');
select is(pg_temp.en_attente(), 0, 'et plus dans la liste : ni famille, ni adresse');
select throws_ok(format('select public.preparer_renvoi_famille(%L)', :'inv'), '23514', 'déjà acceptée', 'ni renvoyé');
select throws_ok($$select public.preparer_famille_invitee('d2@example.test')$$, '23514', 'adresse connue',
  'ni invité de nouveau');

-- Dix envois par jour, dix familles.
reset role;
insert into private.envois_famille (le) select now() from generate_series(1, 9);
set local role authenticated;
select throws_ok($$select public.preparer_famille_invitee('d3@example.test')$$, '23514', 'trop d''envois',
  'dix envois en 24 heures');
reset role;
update private.envois_famille set le = now() - interval '25 hours';
insert into public.familles (creee_le) select now() from generate_series(1, 7);
set local role authenticated;
select is(public.familles_invitees() -> 'envois', '10', 'le lendemain, les envois reviennent');
select is(public.familles_invitees() -> 'places', '0', 'dix familles : plus de place');
select throws_ok($$select public.preparer_famille_invitee('d3@example.test')$$, '23514', 'plus de place',
  'dix familles : refusé');

-- Un code donné par l'ancienne version, avant la migration, sert encore.
reset role;
delete from public.familles where consentement_le is null and id <> :'fam';
insert into public.invitations_parents (genre, empreinte_code, cree_par) values ('nouvelle', repeat('2', 64), :admin);
set local role service_role;
set local request.jwt.claims = '{"role":"service_role"}';
select is(public.reserver_invitation(repeat('2', 64)) ->> 'genre', 'nouvelle', 'un code déjà donné sert jusqu''à sa fin');

select * from finish();
rollback;
