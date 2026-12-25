-- Les listes modifiables des deux côtés (migration 7) : qui lit, qui écrit, versions et limites. Données fabriquées.
-- Famille A : parent …01, tablette …a1 (enfantA1), tablette …a2 (enfantA2). Famille B : parent …b0.
begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

insert into auth.users (id, email) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'parent-a@example.test'),
  ('aaaaaaaa-0000-0000-0000-0000000000a1', 'tablette-a1@example.test'),
  ('aaaaaaaa-0000-0000-0000-0000000000a2', 'tablette-a2@example.test'),
  ('bbbbbbbb-0000-0000-0000-0000000000b0', 'parent-b@example.test'),
  ('cccccccc-0000-0000-0000-000000000001', 'sans-famille@example.test');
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
-- un parent n'écrit que pour un enfant dont la famille a une copie
insert into public.copies (famille_id, enfant_gid, contenu, version_format, appareil_id)
  select famille_id, enfant_gid, '{"v":1}', 3, appareil_id from public.appareil_enfants;

-- Un raccourci pour ajouter une ligne chez A.
create function pg_temp.ajouter(p_gid text, p_genre text, p_id text, p_contenu jsonb default '{"t":"Essai","c":5}')
returns void language sql as $$
  insert into public.reglages (famille_id, enfant_gid, genre, local_id, contenu)
  values ('fa000000-0000-0000-0000-000000000000', p_gid, p_genre, p_id, p_contenu)
$$;

-- La tablette : ses enfants, et eux seuls.
set local role authenticated;
set local request.jwt.claims = '{"sub":"aaaaaaaa-0000-0000-0000-0000000000a1","role":"authenticated"}';
select lives_ok($$select pg_temp.ajouter('enfantA1', 'recompense', 'r1')$$, 'la tablette ajoute pour son enfant');
select results_eq(
  $$select version, modifie_depuis from public.reglages$$, $$values (1, 'tablette')$$,
  'version 1, marquée « tablette » par le serveur');
select throws_ok(
  $$select pg_temp.ajouter('enfantA2', 'recompense', 'r1')$$, '42501', null, 'mais pas pour la fratrie non reliée');
select throws_ok($$delete from public.reglages$$, '42501', null, 'la tablette n''efface aucune ligne');
select throws_ok(
  $$update public.reglages set version = 50$$, '42501', null, 'elle ne choisit pas la version');
select throws_ok(
  $$update public.reglages set local_id = 'r2'$$, '42501', null, 'elle ne change pas l''identifiant');
select throws_ok(
  $$select modifie_par from public.reglages$$, '42501', null, 'elle ne voit pas quel compte a modifié');

-- Le parent : toute sa famille, et une écriture seulement sur la version qu'il a lue.
set local request.jwt.claims = '{"sub":"aaaaaaaa-0000-0000-0000-000000000001","role":"authenticated"}';
select lives_ok($$select pg_temp.ajouter('enfantA2', 'habitude', 'ha1')$$, 'le parent ajoute pour l''autre enfant');
select results_eq(
  $$update public.reglages set contenu = '{"t":"Parc","a":"حديقة","c":12,"ic":"tree"}'
    where enfant_gid = 'enfantA1' and version = 1 returning version, modifie_depuis$$,
  $$values (2, 'parent')$$, 'le parent modifie, la version avance');
select is_empty(
  $$update public.reglages set contenu = '{"t":"Trop tard","c":3}'
    where enfant_gid = 'enfantA1' and version = 1 returning 1$$,
  'une écriture sur une ancienne version ne change rien');
select results_eq(
  $$update public.reglages set actif = false where enfant_gid = 'enfantA1' and version = 2 returning version$$,
  array[3], 'supprimer garde la ligne et avance la version');
select throws_ok($$delete from public.reglages$$, '42501', null, 'un parent n''efface pas de ligne non plus');

-- Les autres : rien.
set local request.jwt.claims = '{"sub":"aaaaaaaa-0000-0000-0000-0000000000a1","role":"authenticated"}';
select results_eq(
  $$select distinct enfant_gid from public.reglages$$, array['enfantA1'], 'la tablette ne lit que son enfant');
select is_empty(
  $$update public.reglages set actif = false where enfant_gid = 'enfantA2' returning 1$$,
  'et ne modifie pas la fratrie');
set local request.jwt.claims = '{"sub":"bbbbbbbb-0000-0000-0000-0000000000b0","role":"authenticated"}';
select is_empty($$select 1 from public.reglages$$, 'une autre famille ne lit rien');
select is_empty($$update public.reglages set actif = false returning 1$$, 'et ne modifie rien');
select throws_ok($$select pg_temp.ajouter('enfantA1', 'recompense', 'x1')$$, '42501', null, 'et n''ajoute rien');
set local request.jwt.claims = '{"sub":"cccccccc-0000-0000-0000-000000000001","role":"authenticated"}';
select is_empty($$select 1 from public.reglages$$, 'un compte sans famille ne lit rien');
select throws_ok(
  $$select pg_temp.ajouter('enfantA1', 'recompense', 'x1')$$, '42501', null, 'un compte sans famille n''ajoute rien');

-- Les limites : 8 habitudes, 12 bonnes actions, 30 récompenses ; une suppression libère une place.
set local request.jwt.claims = '{"sub":"aaaaaaaa-0000-0000-0000-000000000001","role":"authenticated"}';
select lives_ok(
  $$select pg_temp.ajouter('enfantA2', 'habitude', 'ha' || n) from generate_series(2, 8) n$$, 'huit habitudes');
select throws_ok(
  $$select pg_temp.ajouter('enfantA2', 'habitude', 'ha9')$$, '23514', 'liste pleine', 'pas une neuvième');
select lives_ok(
  $$update public.reglages set contenu = '{"t":"Lit","c":2}' where local_id = 'ha8'$$,
  'une liste pleine se modifie encore');
select lives_ok($$update public.reglages set actif = false where local_id = 'ha8'$$, 'une place se libère');
select lives_ok($$select pg_temp.ajouter('enfantA2', 'habitude', 'ha9')$$, 'la neuvième passe alors');
select throws_ok(
  $$update public.reglages set actif = true where local_id = 'ha8'$$, '23514', 'liste pleine',
  'une habitude supprimée ne revient pas au-delà de la limite');
select lives_ok(
  $$select pg_temp.ajouter('enfantA2', 'bonne_action', 'b' || n) from generate_series(1, 12) n$$, 'douze actions');
select throws_ok(
  $$select pg_temp.ajouter('enfantA2', 'bonne_action', 'b13')$$, '23514', 'liste pleine', 'pas une treizième');
select lives_ok(
  $$select pg_temp.ajouter('enfantA2', 'recompense', 'r' || n) from generate_series(1, 30) n$$, 'trente récompenses');
select throws_ok(
  $$select pg_temp.ajouter('enfantA2', 'recompense', 'r31')$$, '23514', 'liste pleine', 'pas une de plus');

-- Un contenu que l'application ne saurait pas lire est refusé.
select throws_ok(
  format($$select pg_temp.ajouter('enfantA1', %L, 'z1', %L)$$, genre, contenu), '23514', null, 'refusé : ' || quoi)
from (values
  ('recompense', '{"t":"x","c":201}', 'plus de 200 étoiles'),
  ('recompense', '{"t":"x","c":0}', 'zéro étoile'),
  ('habitude', '{"t":"x","c":21}', 'plus de 20 pièces'),
  ('habitude', '{"t":"x","c":1.5}', 'une pièce et demie'),
  ('habitude', '{"t":"x","c":"5"}', 'un nombre écrit en texte'),
  ('habitude', '{"t":"x"}', 'sans pièces'),
  ('habitude', '{"c":1}', 'sans nom'),
  ('habitude', '{"t":"x","c":1,"z":"y"}', 'un champ inconnu'),
  ('habitude', '{"t":"x","c":1,"i":"123456789"}', 'un dessin trop long'),
  ('habitude', jsonb_build_object('t', repeat('x', 61), 'c', 1)::text, 'un nom trop long'),
  ('habitude', '[]', 'une liste'),
  ('motif', '{"t":"x","c":1}', 'un malus rangé chez un enfant'),
  ('malus', '{"t":"x","c":1}', 'un genre inconnu')
) cas (genre, contenu, quoi);
select lives_ok(
  $$select pg_temp.ajouter('enfantA1', 'habitude', 'z2', '{"t":"Lit","a":"سرير","k":"lit","c":20,"i":"🛏️","o":3}')$$,
  'un contenu complet est accepté');

-- Les malus : une seule liste pour la famille, 12 au plus.
select lives_ok($$select pg_temp.ajouter('FAMILLE', 'motif', 'm1')$$, 'le parent ajoute un malus');
set local request.jwt.claims = '{"sub":"bbbbbbbb-0000-0000-0000-0000000000b0","role":"authenticated"}';
select throws_ok(
  $$select pg_temp.ajouter('FAMILLE', 'motif', 'x1')$$, '42501', null, 'une autre famille n''en ajoute pas ici');
set local request.jwt.claims = '{"sub":"aaaaaaaa-0000-0000-0000-0000000000a1","role":"authenticated"}';
select results_eq(
  $$update public.reglages set contenu = '{"t":"Dispute","c":2}' where enfant_gid = 'FAMILLE' returning version$$,
  array[2], 'une tablette de la famille le modifie');
set local request.jwt.claims = '{"sub":"aaaaaaaa-0000-0000-0000-0000000000a2","role":"authenticated"}';
select results_eq(
  $$select contenu ->> 't' from public.reglages where genre = 'motif'$$, array['Dispute'], 'l''autre le reçoit');
select lives_ok(
  $$select pg_temp.ajouter('FAMILLE', 'motif', 'm' || n) from generate_series(2, 12) n$$, 'douze malus');
select throws_ok(
  $$select pg_temp.ajouter('FAMILLE', 'motif', 'm13')$$, '23514', 'liste pleine', 'pas un treizième');
select throws_ok(
  $$select pg_temp.ajouter('FAMILLE', 'habitude', 'z4')$$, '23514', null, 'aucune autre liste n''est commune');
select throws_ok(
  $$select pg_temp.ajouter('FAMILLE', 'motif', 'z5', '{"t":"x","c":21}')$$, '23514', null, 'pas plus de 20 étoiles');
select throws_ok(
  format($$select pg_temp.ajouter('FAMILLE', 'motif', 'z6', %L)$$, jsonb_build_object('t', repeat('x', 51), 'c', 1)),
  '23514', null, 'un nom de malus : 50 caractères');
set local request.jwt.claims = '{"sub":"bbbbbbbb-0000-0000-0000-0000000000b0","role":"authenticated"}';
select is_empty($$select 1 from public.reglages where genre = 'motif'$$, 'une autre famille ne les lit pas');
select throws_ok(
  $$insert into public.reglages (famille_id, enfant_gid, genre, local_id, contenu)
    values ('fb000000-0000-0000-0000-000000000000', 'FAMILLE', 'motif', 'm1', '{"t":"x","c":1}')$$,
  '42501', null, 'sans enfant en ligne, un parent n''en ajoute pas chez lui');
set local request.jwt.claims = '{"sub":"aaaaaaaa-0000-0000-0000-000000000001","role":"authenticated"}';

-- Migration 10 : une habitude peut ne rapporter aucune pièce ; le reste garde son minimum.
select lives_ok(
  $$select pg_temp.ajouter('enfantA1', 'habitude', 'zero', '{"t":"Lit","c":0}')$$, 'une habitude à 0 pièce');
select throws_ok(
  $$select pg_temp.ajouter('enfantA1', 'bonne_action', 'zero', '{"t":"x","c":0}')$$, '23514', null,
  'pas une bonne action à 0 pièce');
select throws_ok(
  $$select pg_temp.ajouter('enfantA1', 'recompense', 'zero', '{"t":"x","c":0}')$$, '23514', null,
  'ni une récompense gratuite');

-- Migration 10 : le coefficient des malus, une ligne pour toute la famille.
select lives_ok($$select pg_temp.ajouter('FAMILLE', 'coef', 'coef', '{"c":0.5}')$$, 'le parent règle le coefficient');
select results_eq(
  $$update public.reglages set contenu = '{"c":1}' where genre = 'coef' and version = 1 returning version$$,
  array[2], 'il le change');
select lives_ok($$update public.reglages set contenu = '{"c":0}' where genre = 'coef'$$, 'et le remet à zéro');
select throws_ok(
  format($$update public.reglages set contenu = %L where genre = 'coef'$$, contenu), '23514', null, 'refusé : ' || quoi)
from (values
  ('{"c":2}', 'plus de 1'),
  ('{"c":0.25}', 'un quart'),
  ('{"c":-1}', 'négatif'),
  ('{"c":"1"}', 'écrit en texte'),
  ('{}', 'vide'),
  ('{"c":1,"t":"x"}', 'un champ de plus')
) cas (contenu, quoi);
select throws_ok(
  $$update public.reglages set actif = false where genre = 'coef'$$, '23514', null, 'il ne se supprime pas');
select throws_ok(
  $$select pg_temp.ajouter('FAMILLE', 'coef', 'autre', '{"c":1}')$$, '23514', null, 'une seule ligne par famille');
select throws_ok(
  $$select pg_temp.ajouter('enfantA1', 'coef', 'coef', '{"c":1}')$$, '23514', null, 'jamais chez un seul enfant');
set local request.jwt.claims = '{"sub":"aaaaaaaa-0000-0000-0000-0000000000a2","role":"authenticated"}';
select results_eq(
  $$update public.reglages set contenu = '{"c":0.5}' where genre = 'coef' returning modifie_depuis$$,
  $$values ('tablette')$$, 'une tablette de la famille le lit et le change');
set local request.jwt.claims = '{"sub":"bbbbbbbb-0000-0000-0000-0000000000b0","role":"authenticated"}';
select is_empty($$select 1 from public.reglages where genre = 'coef'$$, 'une autre famille ne le lit pas');
select is_empty($$update public.reglages set contenu = '{"c":1}' returning 1$$, 'et ne le change pas');
set local request.jwt.claims = '{"sub":"aaaaaaaa-0000-0000-0000-000000000001","role":"authenticated"}';

-- Après une demande de retrait : plus d'écriture, ni par le parent ni par les tablettes.
select lives_ok($$select public.demander_retrait()$$, 'le parent demande le retrait');
select throws_ok(
  $$select pg_temp.ajouter('enfantA1', 'habitude', 'z3')$$, '42501', null, 'retrait : le parent n''ajoute plus rien');
select is_empty(
  $$update public.reglages set actif = false returning 1$$, 'retrait : le parent ne modifie plus rien');
set local request.jwt.claims = '{"sub":"aaaaaaaa-0000-0000-0000-0000000000a1","role":"authenticated"}';
select is_empty($$select 1 from public.reglages$$, 'tablette retirée : plus rien à lire');
select throws_ok(
  $$select pg_temp.ajouter('enfantA1', 'habitude', 'z3')$$, '42501', null, 'tablette retirée : plus rien à écrire');

reset role;
delete from public.familles where id = 'fa000000-0000-0000-0000-000000000000';
select is_empty(
  $$select 1 from public.reglages where famille_id = 'fa000000-0000-0000-0000-000000000000'$$,
  'supprimer la famille efface ses réglages');

select * from finish();
rollback;
