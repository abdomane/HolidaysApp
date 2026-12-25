-- Les plans de vacances en ligne (migration 9) : contenu, limites, dates croisées, plan terminé. Données fabriquées.
-- Famille A : parent …01, tablette …a1 (enfantA1), tablette …a2 (enfantA2). Famille B : parent …b0.
begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

insert into auth.users (id, email) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'parent-a@example.test'),
  ('aaaaaaaa-0000-0000-0000-0000000000a1', 'tablette-a1@example.test'),
  ('aaaaaaaa-0000-0000-0000-0000000000a2', 'tablette-a2@example.test'),
  ('bbbbbbbb-0000-0000-0000-0000000000b0', 'parent-b@example.test');
insert into public.familles (id, consentement_version, consentement_le, consentement_par) values
  ('fa000000-0000-0000-0000-000000000000', '1', now(), 'aaaaaaaa-0000-0000-0000-000000000001'),
  ('fb000000-0000-0000-0000-000000000000', '1', now(), 'bbbbbbbb-0000-0000-0000-0000000000b0');
insert into public.parents (famille_id, compte_id, role) values
  ('fa000000-0000-0000-0000-000000000000', 'aaaaaaaa-0000-0000-0000-000000000001', 'proprietaire'),
  ('fb000000-0000-0000-0000-000000000000', 'bbbbbbbb-0000-0000-0000-0000000000b0', 'proprietaire');
insert into public.appareils (id, famille_id, compte_id, relie_par) values
  ('da000000-0000-0000-0000-000000000001', 'fa000000-0000-0000-0000-000000000000',
   'aaaaaaaa-0000-0000-0000-0000000000a1', 'aaaaaaaa-0000-0000-0000-000000000001'),
  ('da000000-0000-0000-0000-000000000002', 'fa000000-0000-0000-0000-000000000000',
   'aaaaaaaa-0000-0000-0000-0000000000a2', 'aaaaaaaa-0000-0000-0000-000000000001');
insert into public.appareil_enfants (appareil_id, famille_id, enfant_gid) values
  ('da000000-0000-0000-0000-000000000001', 'fa000000-0000-0000-0000-000000000000', 'enfantA1'),
  ('da000000-0000-0000-0000-000000000002', 'fa000000-0000-0000-0000-000000000000', 'enfantA2');
insert into public.copies (famille_id, enfant_gid, contenu, version_format, appareil_id)
  select famille_id, enfant_gid, '{"v":1}', 3, appareil_id from public.appareil_enfants;

-- Un plan de 14 jours qui commence dans « dans » jours, tel que la tablette l'écrit ; « autre » remplace des champs.
create function pg_temp.plan(dans integer default 100, autre jsonb default '{}') returns jsonb language sql as $$
  select jsonb_build_object(
    't', 'Vacances essai', 'start', (current_date + dans)::text, 'end', (current_date + dans + 13)::text,
    'per', 3, 'cdl', 2, 'goal', 3, 'tasks', '["h","j","l","cabc"]'::jsonb,
    'cust', '{"cabc":{"t":"Sport","ic":"ball","col":"turq","note":false,"lg":"","k":"sport"}}'::jsonb,
    'pcm', '{"h":2}'::jsonb, 'types', jsonb_build_object((current_date + dans + 1)::text, 'c'),
    'mem', '{"n":59,"a":1,"b":24}'::jsonb,
    'rev', '{"t":"Juz Amma","auto":true,"j":[30],"l":[114,113,112]}'::jsonb) || autre
$$;
create function pg_temp.ajouter(p_gid text, p_id text, p_contenu jsonb default pg_temp.plan()) returns void
language sql as $$
  insert into public.reglages (famille_id, enfant_gid, genre, local_id, contenu)
  values ('fa000000-0000-0000-0000-000000000000', p_gid, 'plan', p_id, p_contenu)
$$;

set local role authenticated;
set local request.jwt.claims = '{"sub":"aaaaaaaa-0000-0000-0000-0000000000a1","role":"authenticated"}';
select lives_ok($$select pg_temp.ajouter('enfantA1', 'plan0001')$$, 'la tablette envoie le plan de son enfant');
select results_eq(
  $$select contenu from public.reglages$$, $$select pg_temp.plan()$$, 'le plan revient sans rien perdre ni inventer');
select throws_ok($$select pg_temp.ajouter('enfantA2', 'plan0002')$$, '42501', null, 'pas pour la fratrie');

set local request.jwt.claims = '{"sub":"aaaaaaaa-0000-0000-0000-000000000001","role":"authenticated"}';
select results_eq(
  $$update public.reglages set contenu = pg_temp.plan(101, '{"ta":"عطلة"}') where version = 1 returning version$$,
  array[2], 'le parent modifie le plan');
select is_empty(
  $$update public.reglages set contenu = pg_temp.plan(102) where version = 1 returning 1$$,
  'une écriture sur une ancienne version ne change rien');
select lives_ok($$select pg_temp.ajouter('enfantA2', 'plan0001')$$, 'le même plan pour un autre enfant');

-- Un contenu que l'application ne saurait pas lire, ou hors bornes, est refusé.
select throws_ok(
  format($$select pg_temp.ajouter('enfantA1', 'refus', pg_temp.plan(200) || %L::jsonb)$$, autre),
  '23514', null, 'refusé : ' || quoi)
from (values
  ('{"z":1}', 'un champ inconnu'),
  ('{"d":{}}', 'des journées'),
  ('{"name":"Amira"}', 'le prénom'),
  ('{"per":7}', 'plus de 6 versets par jour'),
  ('{"per":2.5}', 'deux versets et demi'),
  ('{"cdl":7}', 'plus de 6 versets au centre'),
  ('{"goal":0}', 'zéro histoire'),
  ('{"goal":"3"}', 'un nombre écrit en texte'),
  (jsonb_build_object('t', repeat('x', 41))::text, 'un nom de plan trop long'),
  (jsonb_build_object('ta', repeat('x', 41))::text, 'un nom arabe trop long'),
  ('{"start":"2027-02-30"}', 'un jour qui n''existe pas'),
  ('{"end":"bientôt"}', 'une fin illisible'),
  ('{"tasks":[]}', 'aucune tâche'),
  ('{"tasks":["h","j","l","e","a","cabc","c1","c2","c3","c4","c5"],"cust":{"cabc":{"t":"x"},"c1":{"t":"x"},
    "c2":{"t":"x"},"c3":{"t":"x"},"c4":{"t":"x"},"c5":{"t":"x"}}}', 'onze tâches'),
  ('{"tasks":["h","h"]}', 'deux fois la même tâche'),
  ('{"tasks":["z"]}', 'une tâche inconnue'),
  ('{"tasks":["cxyz"]}', 'une tâche libre non décrite'),
  ('{"tasks":{}}', 'des tâches en vrac'),
  (jsonb_build_object('cust', jsonb_build_object('cabc', jsonb_build_object('t', repeat('x', 41))))::text,
    'un nom de tâche trop long'),
  ('{"cust":{"cabc":{"t":"x","lg":"de"}}}', 'une langue inconnue'),
  ('{"cust":{"cabc":{"t":"x","z":1}}}', 'un champ de tâche inconnu'),
  ((select jsonb_build_object('cust', jsonb_object_agg('c' || n, '{"t":"x"}'::jsonb) || '{"cabc":{"t":"x"}}')
    from generate_series(1, 40) n)::text, '41 tâches libres'),
  ('{"pcm":{"h":11}}', 'plus de 10 pièces par tâche'),
  ('{"types":{"2020-01-01":"c"}}', 'une journée hors du plan'),
  (jsonb_build_object('types', jsonb_build_object((current_date + 201)::text, 'x'))::text, 'un type de journée inconnu'),
  ('{"mem":{"n":2,"a":1,"b":61}}', 'plus de 60 versets'),
  ('{"mem":{"n":115,"a":1,"b":2}}', 'une sourate qui n''existe pas'),
  ('{"mem":{"n":59,"a":5,"b":4}}', 'des versets à l''envers'),
  ('{"rev":{"t":"x","auto":false,"j":[],"l":[115]}}', 'une sourate à réviser inconnue'),
  ('{"rev":{"t":"x","auto":false,"j":[1],"l":[]}}', 'un juz inconnu')
) cas (autre, quoi);
select throws_ok(
  format($$select pg_temp.ajouter('enfantA1', 'refus', pg_temp.plan(200, %L))$$,
    jsonb_build_object('end', (current_date + 262)::text, 'types', '{}'::jsonb)),
  '23514', null, 'refusé : 63 jours');
select throws_ok(
  $$select pg_temp.ajouter('enfantA1', 'refus', pg_temp.plan(200) - 'mem')$$, '23514', null, 'refusé : champ absent');
select throws_ok(
  $$select pg_temp.ajouter('enfantA1', 'refus', '[]')$$, '23514', null, 'refusé : une liste');
select lives_ok(
  format($$select pg_temp.ajouter('enfantA1', 'plan0062', pg_temp.plan(200, %L))$$,
    jsonb_build_object('end', (current_date + 261)::text)),
  '62 jours passent');

-- Le plus gros plan que les bornes permettent tient dans la taille limite (noms en arabe, 40 tâches libres).
select lives_ok($$
  select pg_temp.ajouter('enfantA1', 'planmax', pg_temp.plan(400, jsonb_build_object(
    't', repeat('ع', 40), 'ta', repeat('ع', 40), 'end', (current_date + 461)::text,
    'tasks', (select jsonb_agg('cabcdefgh' || lpad(n::text, 2, '0')) from generate_series(1, 10) n),
    'cust', (select jsonb_object_agg('cabcdefgh' || lpad(n::text, 2, '0'), jsonb_build_object(
      't', repeat('ع', 40), 'ic', 'clock', 'col', 'menthe', 'note', false, 'lg', 'ar', 'k', 'lecture'))
      from generate_series(1, 40) n),
    'pcm', (select jsonb_object_agg('cabcdefgh' || lpad(n::text, 2, '0'), 10) from generate_series(1, 40) n),
    'types', (select jsonb_object_agg((current_date + n)::text, 'c') from generate_series(400, 461) n),
    'rev', jsonb_build_object('t', repeat('ع', 40), 'auto', false, 'j', '[28,29,30]'::jsonb,
      'l', (select jsonb_agg(n) from generate_series(1, 114) n)))))
$$, 'le plus gros plan permis tient dans 16 Ko');

-- Jamais deux plans d'un enfant aux mêmes dates ; le lendemain de la fin, c'est possible.
select throws_ok(
  $$select pg_temp.ajouter('enfantA1', 'croise', pg_temp.plan(114))$$, '23514', 'plan croisé',
  'un plan qui commence le dernier jour d''un autre est refusé');
select lives_ok($$select pg_temp.ajouter('enfantA1', 'suite', pg_temp.plan(115))$$, 'le lendemain, il passe');
select throws_ok(
  $$update public.reglages set contenu = pg_temp.plan(110) where enfant_gid = 'enfantA1' and local_id = 'suite'$$,
  '23514', 'plan croisé', 'des dates déplacées sur un autre plan sont refusées');

-- 12 plans par enfant ; un plan retiré libère une place et ne garde que ses dates.
select lives_ok(
  $$select pg_temp.ajouter('enfantA2', 'p' || n, pg_temp.plan(100 + 20 * n)) from generate_series(1, 11) n$$,
  'douze plans');
select throws_ok(
  $$select pg_temp.ajouter('enfantA2', 'p12', pg_temp.plan(900))$$, '23514', 'liste pleine', 'pas un treizième');
select lives_ok(
  $$update public.reglages set actif = false where enfant_gid = 'enfantA2' and local_id = 'p1'$$, 'un plan retiré');
select results_eq(
  $$select contenu from public.reglages where enfant_gid = 'enfantA2' and local_id = 'p1'$$,
  $$select jsonb_build_object('start', (current_date + 120)::text, 'end', (current_date + 133)::text)$$,
  'retiré, il ne garde que ses dates');
select lives_ok($$select pg_temp.ajouter('enfantA2', 'p12', pg_temp.plan(120))$$, 'ses dates et sa place se libèrent');
select throws_ok(
  $$update public.reglages set actif = true, contenu = pg_temp.plan(900)
    where enfant_gid = 'enfantA2' and local_id = 'p1'$$, '23514', 'liste pleine', 'il ne revient pas en trop');
select throws_ok(
  $$insert into public.reglages (famille_id, enfant_gid, genre, local_id, contenu)
    values ('fa000000-0000-0000-0000-000000000000', 'FAMILLE', 'plan', 'x1', pg_temp.plan(900))$$,
  '23514', null, 'un plan n''est jamais commun à la famille');

-- Un plan terminé : un parent le renomme, et rien d'autre ; la tablette peut envoyer un réglage en retard.
select lives_ok($$select pg_temp.ajouter('enfantA1', 'fini', pg_temp.plan(-40))$$, 'un plan terminé arrive en ligne');
select lives_ok(
  $$update public.reglages set contenu = pg_temp.plan(-40, '{"t":"Automne","ta":"الخريف"}')
    where local_id = 'fini'$$, 'le parent le renomme');
select throws_ok(
  $$update public.reglages set contenu = pg_temp.plan(-40, '{"goal":1}') where local_id = 'fini'$$,
  '23514', 'plan terminé', 'mais ne change pas ses réglages');
select throws_ok(
  $$update public.reglages set contenu = pg_temp.plan(300) where local_id = 'fini'$$,
  '23514', 'plan terminé', 'ni ses dates');
select throws_ok(
  $$update public.reglages set actif = false where local_id = 'fini'$$, '23514', 'plan terminé', 'ni ne le retire');
set local request.jwt.claims = '{"sub":"aaaaaaaa-0000-0000-0000-0000000000a1","role":"authenticated"}';
select lives_ok(
  $$update public.reglages set contenu = pg_temp.plan(-40, '{"goal":1}') where local_id = 'fini'$$,
  'la tablette, si');
select lives_ok(
  $$update public.reglages set actif = false where local_id = 'fini'$$, 'et elle retire un plan terminé vide');

-- Les autres : rien.
set local request.jwt.claims = '{"sub":"bbbbbbbb-0000-0000-0000-0000000000b0","role":"authenticated"}';
select is_empty($$select 1 from public.reglages$$, 'une autre famille ne lit rien');
select is_empty($$update public.reglages set actif = false returning 1$$, 'et ne modifie rien');
select throws_ok($$select pg_temp.ajouter('enfantA1', 'x1')$$, '42501', null, 'et n''ajoute rien');
set local request.jwt.claims = '{"sub":"aaaaaaaa-0000-0000-0000-0000000000a2","role":"authenticated"}';
select results_eq(
  $$select distinct enfant_gid from public.reglages$$, array['enfantA2'], 'une tablette ne lit que son enfant');

-- Effacer un enfant efface aussi ses plans.
set local request.jwt.claims = '{"sub":"aaaaaaaa-0000-0000-0000-000000000001","role":"authenticated"}';
select lives_ok($$select public.effacer_enfant('enfantA1')$$, 'le parent efface un enfant');
select is_empty(
  $$select 1 from public.reglages where enfant_gid = 'enfantA1'$$, 'ses plans sont effacés avec lui');

-- Après une demande de retrait : plus d'écriture.
select lives_ok($$select public.demander_retrait()$$, 'le parent demande le retrait');
select is_empty(
  $$update public.reglages set actif = false returning 1$$, 'retrait : le parent ne modifie plus rien');
set local request.jwt.claims = '{"sub":"aaaaaaaa-0000-0000-0000-0000000000a2","role":"authenticated"}';
select is_empty($$select 1 from public.reglages$$, 'tablette retirée : plus rien à lire');

select * from finish();
rollback;
