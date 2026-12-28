-- Plusieurs groupes (migration 15) : A est avec B dans le groupe 1, et avec C dans le groupe 2, avec le même enfant.
-- B et C ne doivent jamais rien apprendre l'une de l'autre. Données fabriquées.
begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

insert into auth.users (id, email)
  select (repeat(l, 8) || '-0000-0000-0000-0000000000' || l || n)::uuid, l || n || '@example.test'
  from unnest(array['a', 'b', 'c']) l, unnest(array['1', 'f']) n;
insert into public.familles (id, consentement_version, consentement_le, consentement_par)
  select ('f' || l || '000000-0000-0000-0000-000000000000')::uuid, '1', now(),
    (repeat(l, 8) || '-0000-0000-0000-0000000000' || l || '1')::uuid from unnest(array['a', 'b', 'c']) l;
insert into public.parents (famille_id, compte_id, role)
  select id, consentement_par, 'proprietaire' from public.familles;
insert into public.appareils (id, famille_id, compte_id, relie_par)
  select ('d' || l || '000000-0000-0000-0000-000000000000')::uuid, ('f' || l || '000000-0000-0000-0000-000000000000')::uuid,
    (repeat(l, 8) || '-0000-0000-0000-0000000000' || l || 'f')::uuid,
    (repeat(l, 8) || '-0000-0000-0000-0000000000' || l || '1')::uuid from unnest(array['a', 'b', 'c']) l;
insert into public.appareil_enfants (appareil_id, famille_id, enfant_gid)
  select a.id, a.famille_id, 'enfant' || upper(substr(a.id::text, 2, 1)) || n
  from public.appareils a, unnest(array['1', '2']) n;
insert into public.participants (famille_id, enfant_gid, contenu)
  select famille_id, enfant_gid, jsonb_build_object('p', jsonb_build_object('n', enfant_gid), 'j', '{}'::jsonb,
    'm', '{"h":{"2026-12-28":5},"j":{"2026-12-28":7}}'::jsonb)
  from public.appareil_enfants;

create function pg_temp.etre(p_qui text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub',
    repeat(left(p_qui, 1), 8) || '-0000-0000-0000-0000000000' || p_qui, 'role', 'authenticated')::text, true)
$$;
create function pg_temp.cles(p jsonb) returns text language sql as $$
  select coalesce(string_agg(k, ',' order by k), '') from jsonb_object_keys(p) k
$$;
create function pg_temp.enfants() returns text language sql as $$
  select pg_temp.cles(public.echanger_famille() -> 'enfants')
$$;
create function pg_temp.g(p_n text) returns uuid language sql as $$ select current_setting('essai.g' || p_n)::uuid $$;

set local role authenticated;
select pg_temp.etre('a1');
select set_config('essai.c1', public.creer_code_grande_famille(null, 'Cousins', 'A cousine'), true);
select set_config('essai.g1', public.mes_groupes() -> 'groupes' -> 0 ->> 'id', true);
select set_config('essai.c2', public.creer_code_grande_famille(null, 'Voisins', 'A voisine'), true);
select set_config('essai.g2', (select x ->> 'id' from jsonb_array_elements(public.mes_groupes() -> 'groupes') x
  where x ->> 'nom' = 'Voisins'), true);
select lives_ok($$select public.partager_enfant(pg_temp.g(n), 'enfantA1', true) from unnest(array['1', '2']) n$$,
  'A partage le même enfant dans ses deux groupes');
select pg_temp.etre('b1');
select public.demander_grande_famille(current_setting('essai.c1'), 'B', array['enfantB1']);
select pg_temp.etre('c1');
select public.demander_grande_famille(current_setting('essai.c2'), 'C', array['enfantC1']);
select pg_temp.etre('a1');
select throws_ok($$select public.repondre_grande_famille(pg_temp.g('1'), 'fc000000-0000-0000-0000-000000000000', true)$$,
  '42501', null, 'C n''entre pas dans le groupe où elle n''a rien demandé');
select public.repondre_grande_famille(pg_temp.g('1'), 'fb000000-0000-0000-0000-000000000000', true);
select public.repondre_grande_famille(pg_temp.g('2'), 'fc000000-0000-0000-0000-000000000000', true);

-- Les enfants et les familles.
select pg_temp.etre('af');
select is(pg_temp.enfants(), 'enfantA1,enfantA2,enfantB1,enfantC1', 'A voit les enfants de ses deux groupes');
select pg_temp.etre('bf');
select is(pg_temp.enfants(), 'enfantA1,enfantB1,enfantB2', 'B ne voit pas C');
select pg_temp.etre('cf');
select is(pg_temp.enfants(), 'enfantA1,enfantC1,enfantC2', 'C ne voit pas B');
select pg_temp.etre('b1');
select is(jsonb_array_length(public.mes_groupes() -> 'groupes'), 1, 'B ne connaît qu''un groupe');
select unalike(public.mes_groupes()::text, '%oisin%', 'ni le nom de l''autre, ni celui que A y porte');
select is(public.mes_defis() -> 'enfants' -> 'enfantA1' -> 'gr', jsonb_build_array(pg_temp.g('1')),
  'B n''apprend pas que A est dans un autre groupe');
select throws_ok($$select public.creer_code_grande_famille(pg_temp.g('2'))$$, '42501', null, 'B n''invite pas chez C');
select throws_ok($$select public.partager_enfant(pg_temp.g('2'), 'enfantB1', true)$$, '42501', null, 'ni n''y partage');
select throws_ok($$select public.renommer_groupe(pg_temp.g('1'), 'Pirate')$$, '42501', null,
  'seule la famille créatrice renomme');
select throws_ok($$select public.creer_defi('defiB', '{"k":["enfantB1","enfantA1"]}', pg_temp.g('2'))$$, '42501', null,
  'B ne crée pas de défi dans un groupe où elle n''est pas');
select throws_ok($$select public.creer_defi('defiB', '{"k":["enfantB1","enfantC1"]}', pg_temp.g('1'))$$, '22023', null,
  'ni avec un enfant d''un autre groupe');

-- Un défi du groupe 1, sur la mission « h » : C n'en apprend rien, même par l'enfant commun.
select pg_temp.etre('a1');
select throws_ok($$select public.creer_defi('defiMele', '{"k":["enfantB1","enfantC1"]}', pg_temp.g('1'))$$, '22023',
  null, 'A ne mélange pas ses deux groupes');
select throws_ok($$select public.creer_defi('defiUn', '{"k":["enfantA1"]}', pg_temp.g('1'))$$, '22023', null,
  'il faut deux enfants');
select lives_ok($$select public.creer_defi('defiUn', '{"t":"Un","m":"h","k":["enfantA1","enfantB1"],"fin":{"ok":true}}',
  pg_temp.g('1'))$$, 'A crée un défi du groupe 1');
select ok(not (public.mes_defis() -> 'defis' -> 'defiUn' ? 'fin'), 'un défi ne naît pas terminé');
select lives_ok($$select public.creer_defi('defiMaison', '{"k":["enfantA1","enfantA2"]}')$$, 'et un défi de sa famille');
select pg_temp.etre('bf');
select is(pg_temp.cles(public.echanger_famille() -> 'defis'), 'defiUn', 'B voit le défi du groupe, pas celui de la maison');
select is(public.echanger_famille() -> 'enfants' -> 'enfantA1' -> 'm', '{"h": {"2026-12-28": 5}}',
  'et de l''enfant de A, seulement la mission du défi');
select pg_temp.etre('cf');
select is(pg_temp.cles(public.echanger_famille() -> 'defis'), '', 'C ne voit aucun défi');
select ok(not (public.echanger_famille() -> 'enfants' -> 'enfantA1' ? 'm'), 'ni aucun détail par mission');
-- une tablette ne gagne rien à inventer un défi de famille qui nomme l'enfant d'une autre
select ok(not (public.echanger_famille('{"defis":{"defiRuse":{"m":"h","k":["enfantA1","enfantC1"],"u":5}}}')
  -> 'enfants' -> 'enfantA1' ? 'm'), 'même avec un défi inventé');

-- Clore et supprimer : la famille qui a créé le défi, et elle seule. Le premier résultat reste.
select pg_temp.etre('b1');
select throws_ok($$select public.clore_defi('defiUn', '{"w":["enfantB1"]}')$$, '42501', null, 'B ne clôt pas');
select throws_ok($$select public.supprimer_defi('defiUn')$$, '42501', null, 'ni ne supprime');
select pg_temp.etre('a1');
select lives_ok($$select public.clore_defi('defiUn', '{"w":["enfantA1"]}')$$, 'A clôt');
select lives_ok($$select public.clore_defi('defiUn', '{"w":["enfantB1"]}')$$, 'une seconde fois');
select is(public.mes_defis() -> 'defis' -> 'defiUn' -> 'fin' -> 'w', '["enfantA1"]', 'le gagnant ne change pas');
select lives_ok($$select public.supprimer_defi('defiMaison')$$, 'A supprime un défi');
select is(public.mes_defis() -> 'defis' -> 'defiMaison' ->> 'x', '1', 'il est marqué pour les tablettes');

-- Quitter un groupe ne change rien dans l'autre.
select lives_ok($$select public.quitter_grande_famille(pg_temp.g('1'))$$, 'A quitte le groupe 1');
select pg_temp.etre('bf');
select is(pg_temp.enfants(), 'enfantB1,enfantB2', 'B ne voit plus A');
select is(pg_temp.cles(public.echanger_famille() -> 'defis'), '', 'ni son défi');
select pg_temp.etre('cf');
select is(pg_temp.enfants(), 'enfantA1,enfantC1,enfantC2', 'C voit toujours A');
-- Retirer son accord fait quitter tous les groupes.
select pg_temp.etre('a1');
select lives_ok('select public.demander_retrait()', 'A retire son accord');
select pg_temp.etre('cf');
select is(pg_temp.enfants(), 'enfantC1,enfantC2', 'C ne voit plus A');
select throws_ok('select public.mes_defis()', '42501', null, 'une tablette ne lit pas l''écran du parent');
reset role;
set local role anon;
select throws_ok('select public.mes_defis()', '42501', null, 'sans compte, rien');
reset role;

select * from finish();
rollback;
