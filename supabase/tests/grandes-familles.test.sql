-- Grandes familles, défis et malus partagés (migrations 11, 12 et 15). Données fabriquées.
-- Famille A : parents …a1 et …a2, tablette …at (enfantA1). Famille B : parent …b1, tablette …bt (enfantB1, enfantB2).
-- Famille C : parent …c1, tablette …ct (enfantC1), dans aucune grande famille.
begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

insert into auth.users (id, email) values
  ('aaaaaaaa-0000-0000-0000-0000000000a1', 'parent-a1@example.test'),
  ('aaaaaaaa-0000-0000-0000-0000000000a2', 'parent-a2@example.test'),
  ('aaaaaaaa-0000-0000-0000-0000000000af', 'tablette-a@example.test'),
  ('bbbbbbbb-0000-0000-0000-0000000000b1', 'parent-b@example.test'),
  ('bbbbbbbb-0000-0000-0000-0000000000bf', 'tablette-b@example.test'),
  ('cccccccc-0000-0000-0000-0000000000c1', 'parent-c@example.test'),
  ('cccccccc-0000-0000-0000-0000000000cf', 'tablette-c@example.test');
insert into public.familles (id, consentement_version, consentement_le, consentement_par) values
  ('fa000000-0000-0000-0000-000000000000', '1', now(), 'aaaaaaaa-0000-0000-0000-0000000000a1'),
  ('fb000000-0000-0000-0000-000000000000', '1', now(), 'bbbbbbbb-0000-0000-0000-0000000000b1'),
  ('fc000000-0000-0000-0000-000000000000', '1', now(), 'cccccccc-0000-0000-0000-0000000000c1');
insert into public.parents (famille_id, compte_id, role) values
  ('fa000000-0000-0000-0000-000000000000', 'aaaaaaaa-0000-0000-0000-0000000000a1', 'proprietaire'),
  ('fa000000-0000-0000-0000-000000000000', 'aaaaaaaa-0000-0000-0000-0000000000a2', 'parent'),
  ('fb000000-0000-0000-0000-000000000000', 'bbbbbbbb-0000-0000-0000-0000000000b1', 'proprietaire'),
  ('fc000000-0000-0000-0000-000000000000', 'cccccccc-0000-0000-0000-0000000000c1', 'proprietaire');
insert into public.appareils (id, famille_id, compte_id, relie_par) values
  ('da000000-0000-0000-0000-000000000000', 'fa000000-0000-0000-0000-000000000000',
   'aaaaaaaa-0000-0000-0000-0000000000af', 'aaaaaaaa-0000-0000-0000-0000000000a1'),
  ('db000000-0000-0000-0000-000000000000', 'fb000000-0000-0000-0000-000000000000',
   'bbbbbbbb-0000-0000-0000-0000000000bf', 'bbbbbbbb-0000-0000-0000-0000000000b1'),
  ('dc000000-0000-0000-0000-000000000000', 'fc000000-0000-0000-0000-000000000000',
   'cccccccc-0000-0000-0000-0000000000cf', 'cccccccc-0000-0000-0000-0000000000c1');
insert into public.appareil_enfants (appareil_id, famille_id, enfant_gid) values
  ('da000000-0000-0000-0000-000000000000', 'fa000000-0000-0000-0000-000000000000', 'enfantA1'),
  ('db000000-0000-0000-0000-000000000000', 'fb000000-0000-0000-0000-000000000000', 'enfantB1'),
  ('db000000-0000-0000-0000-000000000000', 'fb000000-0000-0000-0000-000000000000', 'enfantB2'),
  ('dc000000-0000-0000-0000-000000000000', 'fc000000-0000-0000-0000-000000000000', 'enfantC1');
insert into public.copies (famille_id, enfant_gid, contenu, version_format, appareil_id)
  select famille_id, enfant_gid, '{"v":1}', 3, appareil_id from public.appareil_enfants;

-- Devenir quelqu'un, et garder un texte d'une étape à l'autre.
create function pg_temp.etre(p_id text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', p_id, 'role', 'authenticated')::text, true)
$$;
create function pg_temp.enfants() returns text language sql as $$
  select coalesce(string_agg(k, ',' order by k), '') from jsonb_object_keys(public.echanger_famille() -> 'enfants') k
$$;
create function pg_temp.defis() returns text language sql as $$
  select coalesce(string_agg(k, ',' order by k), '') from jsonb_object_keys(public.echanger_famille() -> 'defis') k
$$;
\set a1 '''aaaaaaaa-0000-0000-0000-0000000000a1'''
\set a2 '''aaaaaaaa-0000-0000-0000-0000000000a2'''
\set at '''aaaaaaaa-0000-0000-0000-0000000000af'''
\set b1 '''bbbbbbbb-0000-0000-0000-0000000000b1'''
\set bt '''bbbbbbbb-0000-0000-0000-0000000000bf'''
\set c1 '''cccccccc-0000-0000-0000-0000000000c1'''
\set ct '''cccccccc-0000-0000-0000-0000000000cf'''
\set fa '''fa000000-0000-0000-0000-000000000000'''
\set fb '''fb000000-0000-0000-0000-000000000000'''

-- Sans compte : rien. Avec un compte : aucune table en direct.
set local role anon;
select throws_ok('select public.echanger_famille()', '42501', null, 'sans compte, aucun échange');
select throws_ok('select public.mes_groupes()', '42501', null, 'sans compte, aucune grande famille');
select throws_ok('select public.creer_code_grande_famille(null, ''G'', ''X'')', '42501', null, 'sans compte, aucun code');
set local role authenticated;
select pg_temp.etre(:a1);
select throws_ok('select * from public.' || t, '42501', null, 'un parent ne lit pas ' || t || ' en direct')
  from unnest(array['grandes_familles', 'codes_grande_famille', 'grande_famille_membres', 'participants', 'defis',
    'malus_notes', 'partages']) t;
select throws_ok('select public.echanger_famille()', '42501', null, 'l''échange est réservé aux tablettes');

-- Chaque tablette envoie ses enfants, et eux seuls.
select pg_temp.etre(:at);
select lives_ok($$select public.echanger_famille('{"enfants":{
  "enfantA1":{"p":{"n":"Alpha"},"j":{},"u":1},"enfantB1":{"p":{"n":"Intrus"},"j":{},"u":1}}}')$$, 'A envoie');
select is(pg_temp.enfants(), 'enfantA1', 'l''enfant d''une autre tablette est ignoré');
select throws_ok('select public.creer_code_grande_famille(null, ''G'', ''X'')', '42501', null, 'une tablette ne crée pas de code');
select pg_temp.etre(:bt);
select lives_ok($$select public.echanger_famille('{"enfants":{
  "enfantB1":{"p":{"n":"Beta"},"j":{},"u":1},"enfantB2":{"p":{"n":"Discret"},"j":{},"u":1}}}')$$, 'B envoie');
select pg_temp.etre(:ct);
select lives_ok($$select public.echanger_famille('{"enfants":{"enfantC1":{"p":{"n":"Gamma"},"j":{},"u":1}}}')$$,
  'C envoie');

-- Le code : 16 caractères, seule son empreinte est gardée. Ici, c'est le second parent de A qui l'a créé.
select pg_temp.etre(:a2);
select throws_ok('select public.creer_code_grande_famille(null, ''Cousins'')', '23502', null, 'un nom est attendu');
select throws_ok('select public.creer_code_grande_famille(null, '' '', ''A'')', '22023', null, 'un nom de groupe aussi');
select set_config('essai.code', public.creer_code_grande_famille(null, ' Cousins ', ' Famille A '), true);
select matches(current_setting('essai.code'), '^[A-HJKMNP-Z2-9]{16}$', 'un parent non propriétaire crée un code');
reset role;
select set_config('essai.g1', (select id::text from public.grandes_familles), true);
select is(nom, 'Cousins', 'le nom du groupe aussi') from public.grandes_familles;
select is(empreinte_code, encode(sha256(convert_to(current_setting('essai.code'), 'UTF8')), 'hex'),
  'la base ne garde que l''empreinte') from public.codes_grande_famille;
select is(nom, 'Famille A', 'le nom est nettoyé') from public.grande_famille_membres;
select throws_ok($$update public.codes_grande_famille set expire_le = cree_le + interval '8 days'$$,
  '23514', null, 'pas plus de 7 jours');
set local role authenticated;

-- La demande de B. Avant la réponse, personne ne voit rien.
select pg_temp.etre(:b1);
select throws_ok($$select public.demander_grande_famille('AAAABBBBCCCCDDDD', 'B')$$, '22023', 'code refusé',
  'un code faux est refusé');
select lives_ok($$select public.demander_grande_famille(current_setting('essai.code'), 'Famille B',
  array['enfantB1'])$$, 'B demande');
select is(public.mes_groupes() -> 'groupes' -> 0 ->> 'etat', 'attente', 'B attend');
select is(public.mes_groupes() -> 'groupes' -> 0 -> 'familles', '[]', 'B ne voit pas les autres familles');
select is(public.mes_groupes() -> 'groupes' -> 0 ->> 'nom', '', 'ni le nom du groupe');
select throws_ok($$select public.repondre_grande_famille(current_setting('essai.g1')::uuid, 'fb000000-0000-0000-0000-000000000000', true)$$, '42501',
  null, 'B ne s''accepte pas elle-même');
select throws_ok($$select public.creer_code_grande_famille(current_setting('essai.g1')::uuid)$$, '42501', null,
  'B en attente n''invite pas');
select pg_temp.etre(:bt);
select is(pg_temp.enfants(), 'enfantB1,enfantB2', 'en attente, B ne voit pas les enfants de A');
select pg_temp.etre(:at);
select is(pg_temp.enfants(), 'enfantA1', 'en attente, A ne voit pas les enfants de B');

-- Seul le créateur du code voit la demande et y répond.
select pg_temp.etre(:a1);
select is(public.mes_groupes() -> 'groupes' -> 0 -> 'demandes', '[]', 'l''autre parent de A ne voit pas la demande');
select throws_ok($$select public.repondre_grande_famille(current_setting('essai.g1')::uuid, 'fb000000-0000-0000-0000-000000000000', true)$$, '42501',
  null, 'et ne peut pas y répondre, même propriétaire');
select pg_temp.etre(:a2);
select is(public.mes_groupes() -> 'groupes' -> 0 -> 'demandes' -> 0 ->> 'email', 'parent-b@example.test',
  'le créateur du code voit l''adresse');
select lives_ok($$select public.repondre_grande_famille(current_setting('essai.g1')::uuid, 'fb000000-0000-0000-0000-000000000000', true)$$, 'il accepte');
select throws_ok($$select public.repondre_grande_famille(current_setting('essai.g1')::uuid, 'fb000000-0000-0000-0000-000000000000', false)$$, '42501',
  null, 'une réponse donnée ne se refait pas');

-- Acceptée : seulement les enfants choisis, et rien d'autre de la famille.
select pg_temp.etre(:at);
select is(pg_temp.enfants(), 'enfantA1,enfantB1', 'A voit l''enfant choisi par B, pas l''autre');
select is(public.echanger_famille() -> 'enfants' -> 'enfantB1' ->> 'fa', 'false', 'il est marqué d''une autre famille');
select is((select count(*) from public.copies)::int, 1, 'la tablette A ne lit toujours que sa copie');
select pg_temp.etre(:bt);
select is(pg_temp.enfants(), 'enfantB1,enfantB2', 'l''enfant de A n''est pas partagé tant que A ne l''a pas choisi');
select pg_temp.etre(:a1);
select is((select count(*) from public.copies)::int, 1, 'le parent A ne lit que la copie de son enfant');
select throws_ok($$select public.partager_enfant(current_setting('essai.g1')::uuid, 'enfantB2', true)$$, '42501', null, 'A ne partage pas un enfant de B');
select lives_ok($$select public.partager_enfant(current_setting('essai.g1')::uuid, 'enfantA1', true)$$, 'A partage le sien');
select pg_temp.etre(:bt);
select is(pg_temp.enfants(), 'enfantA1,enfantB1,enfantB2', 'B voit alors l''enfant de A');
select pg_temp.etre(:ct);
select is(pg_temp.enfants(), 'enfantC1', 'C, hors du groupe, ne voit personne');

-- Les défis.
select pg_temp.etre(:at);
select pg_temp.etre(:a1);
select lives_ok($$select public.creer_defi('defiCommun', '{"t":"Ensemble","k":["enfantA1","enfantB1"],"b":10}',
  current_setting('essai.g1')::uuid)$$, 'le parent A crée un défi du groupe');
select throws_ok($$select public.creer_defi('defiRefus', '{"k":["enfantA1","enfantB2"]}', current_setting('essai.g1')::uuid)$$, '22023', null,
  'pas avec un enfant qui n''est pas partagé');
select throws_ok($$select public.creer_defi('defiRefus', '{"k":["enfantA1","enfantB1"]}')$$, '22023', null,
  'pas dans un défi de la famille');
select pg_temp.etre(:at);
select lives_ok($$select public.echanger_famille('{"defis":{
  "defiSeul":{"t":"Chez A","k":["enfantA1"],"u":100},
  "defiCache":{"t":"Sans accord","k":["enfantA1","enfantB2","enfantC1"],"u":100}}}')$$, 'la tablette A envoie deux défis');
select is(pg_temp.defis(), 'defiCache,defiCommun,defiSeul', 'A voit les siens');
select pg_temp.etre(:bt);
select is(pg_temp.defis(), 'defiCommun', 'B ne voit que celui de son enfant partagé');
select is(public.echanger_famille('{"defis":{"defiCommun":{"t":"Pirate","k":["enfantB1"],"b":100,"u":900}}}')
  -> 'defis' -> 'defiCommun' ->> 't', 'Ensemble', 'B ne modifie pas le défi de A');
select pg_temp.etre(:ct);
select is(pg_temp.defis(), '', 'C ne voit aucun défi, même si son enfant y est nommé');
select pg_temp.etre(:at);
select is(public.echanger_famille('{"defis":{"defiCommun":{"t":"Ancien","k":[],"u":50}}}')
  -> 'defis' -> 'defiCommun' ->> 't', 'Ensemble', 'une version plus ancienne ne remplace rien');
select ok((public.echanger_famille('{"defis":{"defiSeul":{"t":"Futur","k":["enfantA1"],"u":999999999999999}}}')
  -> 'defis' -> 'defiSeul' ->> 'u')::bigint < 9999999999999, 'une horloge en avance est bornée');

-- Les malus restent dans la famille.
select lives_ok($$select public.echanger_famille('{"malus":{
  "enfantA1":{"malus001":{"t":"Essai","v":2,"u":100}},"enfantB1":{"malus002":{"t":"Intrus","v":50,"u":100}}}}')$$,
  'A note un malus');
select is((public.echanger_famille() -> 'malus')::text, '{"enfantA1": {"malus001": {"t": "Essai", "u": 100, "v": 2}}}',
  'celui donné à l''enfant de B est ignoré');
select pg_temp.etre(:bt);
select is(public.echanger_famille() -> 'malus', '{}', 'B ne voit aucun malus de A');

-- Un profil supprimé sur sa tablette quitte les défis ; une tablette ne retire pas l'enfant d'une autre.
select lives_ok($$select public.echanger_famille('{"retires":["enfantB2","enfantA1"]}')$$, 'B supprime un profil');
select is(pg_temp.enfants(), 'enfantA1,enfantB1', 'il disparaît, celui de A reste');
select lives_ok($$select public.echanger_famille('{"enfants":{"enfantB2":{"p":{"n":"Discret"},"j":{}}}}')$$, 'il revient');

-- Retirer, quitter, retirer son accord.
select pg_temp.etre(:b1);
select throws_ok($$select public.retirer_de_grande_famille(current_setting('essai.g1')::uuid, 'fa000000-0000-0000-0000-000000000000')$$, '42501', null,
  'B ne retire pas A');
select throws_ok($$select public.demander_grande_famille(current_setting('essai.code'), 'B')$$, '23514', 'déjà membre',
  'une famille n''entre pas deux fois');
select lives_ok($$select public.partager_enfant(current_setting('essai.g1')::uuid, 'enfantB1', false)$$, 'B cache son enfant');
select pg_temp.etre(:at);
select is(pg_temp.enfants(), 'enfantA1', 'A ne le voit plus');
select pg_temp.etre(:b1);
select lives_ok($$select public.partager_enfant(current_setting('essai.g1')::uuid, 'enfantB1', true)$$, 'B le montre de nouveau');
select pg_temp.etre(:a1);
select lives_ok($$select public.retirer_de_grande_famille(current_setting('essai.g1')::uuid, 'fb000000-0000-0000-0000-000000000000')$$, 'A retire B');
select pg_temp.etre(:at);
select is(pg_temp.enfants(), 'enfantA1', 'A ne voit plus B');
select pg_temp.etre(:bt);
select is(pg_temp.enfants(), 'enfantB1,enfantB2', 'B ne voit plus A');
select is(pg_temp.defis(), '', 'ni ses défis');

-- Le même code sert encore : B revient, puis demande le retrait de son accord.
select pg_temp.etre(:b1);
select lives_ok($$select public.demander_grande_famille(current_setting('essai.code'), 'B', array['enfantB1'])$$,
  'le code sert à plusieurs demandes');
select pg_temp.etre(:a2);
select lives_ok($$select public.repondre_grande_famille(current_setting('essai.g1')::uuid, 'fb000000-0000-0000-0000-000000000000', true)$$, 'acceptée');
select pg_temp.etre(:b1);
select lives_ok('select public.demander_retrait()', 'B retire son accord');
select throws_ok('select public.mes_groupes()', '42501', null, 'B n''a plus de grande famille');
select pg_temp.etre(:at);
select is(pg_temp.enfants(), 'enfantA1', 'le partage s''est arrêté aussitôt');

-- Code épuisé, expiré, ou famille partie : le même refus.
reset role;
update public.codes_grande_famille set demandes = 10;
set local role authenticated;
select pg_temp.etre(:c1);
select throws_ok($$select public.demander_grande_famille(current_setting('essai.code'), 'C')$$, '22023', 'code refusé',
  'la onzième demande est refusée');
reset role;
update public.codes_grande_famille set demandes = 0, cree_le = now() - interval '8 days', expire_le = now() - interval '1 day';
set local role authenticated;
select throws_ok($$select public.demander_grande_famille(current_setting('essai.code'), 'C')$$, '22023', 'code refusé',
  'un code expiré est refusé');
reset role;
update public.codes_grande_famille set cree_le = now(), expire_le = now() + interval '1 day';
set local role authenticated;
select lives_ok($$select public.demander_grande_famille(current_setting('essai.code'), 'C', null)$$, 'C demande');
select pg_temp.etre(:a2);
select lives_ok($$select public.repondre_grande_famille(current_setting('essai.g1')::uuid, 'fc000000-0000-0000-0000-000000000000', false)$$, 'refusée');
select pg_temp.etre(:c1);
select is(public.mes_groupes() -> 'groupes', '[]', 'C n''attend plus');
select pg_temp.etre(:a2);
select lives_ok($$select public.quitter_grande_famille(current_setting('essai.g1')::uuid)$$, 'A quitte');
reset role;
select is_empty('select 1 from public.grandes_familles', 'une grande famille vide disparaît');
set local role authenticated;
select pg_temp.etre(:c1);
select throws_ok($$select public.demander_grande_famille(current_setting('essai.code'), 'C')$$, '22023', 'code refusé',
  'le code d''une famille partie ne vaut plus rien');

-- Trois codes en cours au plus.
select set_config('essai.code', public.creer_code_grande_famille(null, 'Amis', 'C'), true);
select set_config('essai.g2', public.mes_groupes() -> 'groupes' -> 0 ->> 'id', true);
select lives_ok($$select public.creer_code_grande_famille(current_setting('essai.g2')::uuid)
  from generate_series(1, 2)$$, 'trois codes');
select throws_ok($$select public.creer_code_grande_famille(current_setting('essai.g2')::uuid)$$, '23514',
  'trop de codes', 'pas un quatrième');

-- Cinq groupes au plus, demandes comprises.
select lives_ok($$select public.creer_code_grande_famille(null, 'G' || n, 'C') from generate_series(1, 4) n$$,
  'cinq groupes');
select throws_ok($$select public.creer_code_grande_famille(null, 'Trop', 'C')$$, '23514', 'trop de groupes',
  'pas un sixième');
select throws_ok($$select public.renommer_groupe(current_setting('essai.g2')::uuid, ' ')$$, '22023', null,
  'un groupe garde un nom');
select lives_ok($$select public.renommer_groupe(current_setting('essai.g2')::uuid, ' Voisins ')$$, 'C le renomme');
select ok(public.mes_groupes() -> 'groupes' @> '[{"nom": "Voisins"}]', 'nom changé');

-- Effacer un enfant efface aussi ses scores, ses malus et ses défis.
select pg_temp.etre(:a1);
select lives_ok($$select public.effacer_enfant('enfantA1')$$, 'A efface son enfant');
reset role;
select is_empty($$select enfant_gid from public.participants where enfant_gid = 'enfantA1'
  union all select id from public.malus_notes
  union all select id from public.defis where contenu -> 'k' ? 'enfantA1'$$, 'rien ne reste de lui en ligne');
select is((select contenu from public.defis where id = 'defiSeul'), '{"k": [], "x": 1}', 'un défi sans enfant est vidé');
select is((select contenu ->> 't' from public.defis where id = 'defiCommun'), 'Ensemble',
  'un défi avec un autre enfant continue');

select * from finish();
rollback;
