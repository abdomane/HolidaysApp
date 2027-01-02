-- Les erreurs techniques de l'application (migration 17) : une porte étroite, ouverte à tous. Données fabriquées.
begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

create function pg_temp.jour(p_avant integer default 0) returns date language sql stable as $$
  select (now() at time zone 'utc')::date - p_avant
$$;
create function pg_temp.etre(p_qui text) returns void language sql as $$
  select set_config('request.jwt.claims', case when p_qui = '' then '{"role":"anon"}'
    else json_build_object('sub', p_qui, 'role', 'authenticated')::text end, true)
$$;
-- L'administrateur sur sa page : avec son code (migration 18).
create function pg_temp.etre_administrateur() returns void language sql as $$
  select set_config('request.jwt.claims',
    '{"sub":"aaaaaaaa-0000-0000-0000-000000000001","role":"authenticated","aal":"aal2"}', true)
$$;
-- Une erreur vue il y a p_avant jours.
create function pg_temp.vue(p_avant integer, p_endroit text, p_nombre integer default 1) returns void
language sql as $$
  insert into private.erreurs (jour, version, ecran, type, endroit, nombre)
  values (pg_temp.jour(p_avant), 'abcdef1', 'jardin', 'TypeError', p_endroit, p_nombre)
$$;
insert into auth.users (id, email) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'administrateur@example.test'),
  ('aaaaaaaa-0000-0000-0000-000000000002', 'parent@example.test');
insert into private.administrateurs (compte_id) values ('aaaaaaaa-0000-0000-0000-000000000001');

-- ——— Ce que la table sait ———
select is((select string_agg(column_name, ',' order by ordinal_position) from information_schema.columns
  where table_schema = 'private' and table_name = 'erreurs'), 'jour,version,ecran,type,endroit,nombre',
  'six colonnes : ni famille, ni appareil, ni session, ni adresse, ni heure');

-- ——— Les droits ———
select is((select string_agg(format('%s:%s', p.proname, r), ' ' order by p.proname, r)
  from pg_proc p cross join unnest(array['anon', 'authenticated']) r
  where p.proname in ('signaler_erreur', 'etat_erreurs', 'suivi_erreurs', 'erreurs_groupees', 'rapports_du_jour',
    'menage_erreurs_fait') and has_function_privilege(r, p.oid, 'execute')),
  'etat_erreurs:anon etat_erreurs:authenticated signaler_erreur:anon signaler_erreur:authenticated suivi_erreurs:authenticated',
  'ce que chacun peut appeler');
select is((select count(*)::int from unnest(array['anon', 'authenticated', 'service_role']) r,
  unnest(array['select', 'insert', 'update', 'delete']) d where has_table_privilege(r, 'private.erreurs', d)), 0,
  'personne ne lit ni n''écrit la table en direct');

-- ——— Signaler ———
select pg_temp.etre('');
set local role anon;
select is(public.signaler_erreur('abcdef1', 'jardin', 'TypeError', '12:3456')::text, '', 'sans compte : réponse vide');
select public.signaler_erreur('abcdef1', 'jardin', 'TypeError', '12:3456');
select public.signaler_erreur('abcdef1', 'parent', 'autre', 'inconnu');
reset role;
select results_eq('select jour, version, ecran, type, endroit, nombre from private.erreurs order by nombre desc',
  $$values (pg_temp.jour(), 'abcdef1', 'jardin', 'TypeError', '12:3456', 2),
    (pg_temp.jour(), 'abcdef1', 'parent', 'autre', 'inconnu', 1)$$,
  'la même erreur s''additionne ; la date est celle de la base');

-- ——— Rien d'autre n'entre, et la réponse ne le dit pas ———
set local role anon;
select lives_ok(format('select public.signaler_erreur(%L, %L, %L, %L)', v, e, t, o), 'refus muet : ' || quoi)
from (values
  ('un prénom en guise de version', 'Yasmine', 'jardin', 'Error', '1:2'),
  ('une version trop longue', 'abcdef12', 'jardin', 'Error', '1:2'),
  ('une version suivie d''une ligne', E'abcdef1\nYasmine', 'jardin', 'Error', '1:2'),
  ('un écran inconnu', 'abcdef1', 'Al-Mulk', 'Error', '1:2'),
  ('une adresse en guise d''écran', 'abcdef1', '#invitation=ABCD', 'Error', '1:2'),
  ('un type inconnu', 'abcdef1', 'jardin', 'Yasmine n''a pas récité', '1:2'),
  ('un endroit en mots', 'abcdef1', 'jardin', 'Error', 'https://exemple.test/a.js:1:2'),
  ('un endroit trop long', 'abcdef1', 'jardin', 'Error', '1:123456789'),
  ('un endroit suivi d''une ligne', 'abcdef1', 'jardin', 'Error', E'1:2\nYasmine'),
  ('du vide', null, null, null, null),
  ('un texte énorme', 'abcdef1', 'jardin', 'Error', repeat('9', 100000))) x (quoi, v, e, t, o);
reset role;
select is((select count(*)::int from private.erreurs), 2, 'aucune ligne de plus');

-- ——— Le plafond du jour ———
select pg_temp.vue(1, '9:9', 1900);
update private.erreurs set nombre = 1998 where ecran = 'jardin' and jour = pg_temp.jour();
set local role anon;
select public.signaler_erreur('abcdef1', 'defis', 'Error', '7:1');
select public.signaler_erreur('abcdef1', 'defis', 'Error', '7:2');
select public.signaler_erreur('abcdef1', 'jardin', 'TypeError', '12:3456');
reset role;
select is((select string_agg(endroit || ' ' || nombre, ', ' order by nombre, endroit) from private.erreurs
  where jour = pg_temp.jour()), '7:1 1, inconnu 1, 12:3456 1998',
  '2000 rapports par jour : au-delà, ni ligne ni addition ; hier ne compte pas');

-- ——— L'administrateur ———
select throws_ok('select public.suivi_erreurs()', '42501', null, 'sans compte d''administrateur : refusé');
select pg_temp.etre('aaaaaaaa-0000-0000-0000-000000000002');
set local role authenticated;
select throws_ok('select public.suivi_erreurs()', '42501', null, 'un parent ne lit rien');
reset role;
select pg_temp.etre_administrateur();
set local role authenticated;
select is(public.suivi_erreurs() -> 'plein', 'true', 'le plafond atteint se voit');
reset role;
delete from private.erreurs;
select pg_temp.vue(20, '1:1', 3), pg_temp.vue(2, '1:1', 4), pg_temp.vue(0, '2:2', 5);
insert into private.erreurs (version, ecran, type, endroit) values ('abcdef1', 'defis', 'TypeError', '1:1');
select is(public.suivi_erreurs(), jsonb_build_object('plein', false, 'menage', true, 'erreurs', jsonb_build_array(
  jsonb_build_object('version', 'abcdef1', 'type', 'TypeError', 'endroit', '1:1', 'ecrans', array['defis', 'jardin'],
    'nombre', 8, 'premier', pg_temp.jour(20), 'dernier', pg_temp.jour()),
  jsonb_build_object('version', 'abcdef1', 'type', 'TypeError', 'endroit', '2:2', 'ecrans', array['jardin'],
    'nombre', 5, 'premier', pg_temp.jour(), 'dernier', pg_temp.jour()))),
  'groupées par endroit, les plus fréquentes d''abord');

-- ——— Le veilleur : une erreur n'alerte qu'un matin ———
create function pg_temp.veilleur(p_premier integer) returns text language plpgsql as $$
begin
  delete from private.erreurs;
  -- la même erreur, tous les jours depuis p_premier jours
  perform pg_temp.vue(j, '1:1') from generate_series(0, p_premier) j;
  return (select public.etat_erreurs());
end
$$;
delete from private.erreurs;
select is(public.etat_erreurs(), 'ok', 'aucune erreur : ok');
select is(pg_temp.veilleur(0), 'ok', 'arrivée aujourd''hui : ce sera pour demain matin, une seule fois');
select is(pg_temp.veilleur(1), 'alerte', 'arrivée hier : alerte');
select is(pg_temp.veilleur(2), 'ok', 'la même le lendemain : déjà dite');
select is(pg_temp.veilleur(29), 'ok', 'et pendant 30 jours');
insert into private.erreurs (jour, version, ecran, type, endroit)
  values (pg_temp.jour(1), 'abcdef1', 'parent', 'TypeError', '1:1');
select is(public.etat_erreurs(), 'ok', 'la même, sur un autre écran : toujours déjà dite');
select pg_temp.vue(1, '5:5');
select is(public.etat_erreurs(), 'alerte', 'une autre, arrivée hier : alerte');
delete from private.erreurs;
select pg_temp.vue(33, '1:1');
select is(public.etat_erreurs(), 'alerte', 'des rapports trop vieux sont encore là : le ménage ne passe plus');
select is(public.suivi_erreurs() -> 'menage', 'false', 'et l''administrateur le voit');

-- ——— 30 jours, quel que soit le mode de l'effacement (migration 16) ———
create function pg_temp.menage() returns text language plpgsql as $$
declare
  commande text;
begin
  select j.command into strict commande from cron.job j where j.jobname = 'menage-erreurs' and j.active;
  delete from private.erreurs;
  perform pg_temp.vue(31, '1:1'), pg_temp.vue(30, '2:2'), pg_temp.vue(29, '3:3');
  execute commande;
  return (select string_agg(endroit, ',') from private.erreurs);
end
$$;
select is((select schedule from cron.job where jobname = 'menage-erreurs'), '37 3 * * *', 'le ménage passe chaque nuit');
select is(pg_temp.menage(), '3:3', 'installation : les rapports partent au bout de 30 jours');
select private.regler_effacement('actif');
select is(pg_temp.menage(), '3:3', 'effacement actif : pareil');
select private.regler_effacement('blanc');
select is(pg_temp.menage(), '3:3', 'effacement à blanc : pareil');
select private.regler_effacement('arret');
select is(pg_temp.menage(), '3:3', 'effacement arrêté : pareil');

select * from finish();
rollback;
