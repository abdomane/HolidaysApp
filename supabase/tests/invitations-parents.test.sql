-- Inviter un parent (migration 13). Données fabriquées.
-- Famille A : propriétaire …a1 (administrateur), parent …a2, tablette …af. Famille B : propriétaire …b1.
-- Comptes sans famille : …e1 à …e4 ; …e4 n'a pas vérifié son adresse.
begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

insert into auth.users (id, email, email_confirmed_at) values
  ('aaaaaaaa-0000-0000-0000-0000000000a1', 'a1@example.test', now()),
  ('aaaaaaaa-0000-0000-0000-0000000000a2', 'a2@example.test', now()),
  ('aaaaaaaa-0000-0000-0000-0000000000af', 'tablette@example.test', now()),
  ('bbbbbbbb-0000-0000-0000-0000000000b1', 'b1@example.test', now()),
  ('eeeeeeee-0000-0000-0000-0000000000e1', 'E1@example.test', now()),
  ('eeeeeeee-0000-0000-0000-0000000000e2', 'e2@example.test', now()),
  ('eeeeeeee-0000-0000-0000-0000000000e3', 'e3@example.test', now()),
  ('eeeeeeee-0000-0000-0000-0000000000e4', 'e4@example.test', null);
insert into public.familles (id, consentement_version, consentement_le, consentement_par) values
  ('fa000000-0000-0000-0000-000000000000', '1', now(), 'aaaaaaaa-0000-0000-0000-0000000000a1'),
  ('fb000000-0000-0000-0000-000000000000', '1', now(), 'bbbbbbbb-0000-0000-0000-0000000000b1');
insert into public.parents (famille_id, compte_id, role) values
  ('fa000000-0000-0000-0000-000000000000', 'aaaaaaaa-0000-0000-0000-0000000000a1', 'proprietaire'),
  ('fa000000-0000-0000-0000-000000000000', 'aaaaaaaa-0000-0000-0000-0000000000a2', 'parent'),
  ('fb000000-0000-0000-0000-000000000000', 'bbbbbbbb-0000-0000-0000-0000000000b1', 'proprietaire');
insert into public.appareils (id, famille_id, compte_id, relie_par) values
  ('da000000-0000-0000-0000-000000000000', 'fa000000-0000-0000-0000-000000000000',
   'aaaaaaaa-0000-0000-0000-0000000000af', 'aaaaaaaa-0000-0000-0000-0000000000a1');
insert into public.copies (famille_id, enfant_gid, contenu, version_format, appareil_id) values
  ('fa000000-0000-0000-0000-000000000000', 'enfantA1', '{"v":1}', 3, 'da000000-0000-0000-0000-000000000000');
insert into private.administrateurs (compte_id) values ('aaaaaaaa-0000-0000-0000-0000000000a1');

-- aal2 : sans code vérifié, l'administrateur ne crée plus de code « nouvelle » (migration 19).
create function pg_temp.etre(p_id text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', p_id, 'role', 'authenticated', 'aal', 'aal2')::text, true)
$$;
create function pg_temp.empreinte(p_code text) returns text language sql as $$
  select encode(sha256(convert_to(p_code, 'UTF8')), 'hex')
$$;
\set a1 '''aaaaaaaa-0000-0000-0000-0000000000a1'''
\set a2 '''aaaaaaaa-0000-0000-0000-0000000000a2'''
\set af '''aaaaaaaa-0000-0000-0000-0000000000af'''
\set b1 '''bbbbbbbb-0000-0000-0000-0000000000b1'''
\set e1 '''eeeeeeee-0000-0000-0000-0000000000e1'''
\set e2 '''eeeeeeee-0000-0000-0000-0000000000e2'''
\set e3 '''eeeeeeee-0000-0000-0000-0000000000e3'''
\set e4 '''eeeeeeee-0000-0000-0000-0000000000e4'''

-- Qui peut appeler quoi.
set local role anon;
select throws_ok($$select public.creer_invitation_parent('nouvelle')$$, '42501', null, 'sans compte : pas de code');
select throws_ok($$select public.mes_invitations()$$, '42501', null, 'sans compte : pas de liste');
select throws_ok($$select public.reserver_invitation('x')$$, '42501', null, 'sans compte : pas de réservation');
set local role authenticated;
select pg_temp.etre(:a1);
select throws_ok($$select * from public.invitations_parents$$, '42501', null, 'la table ne se lit pas');
select throws_ok($$select public.reserver_invitation('x')$$, '42501', null, 'réserver : le serveur seulement');
select throws_ok($$select public.rendre_invitation(null)$$, '42501', null, 'rendre : le serveur seulement');
select throws_ok($$select public.compte_de_l_adresse('a1@example.test')$$, '42501', null,
  'chercher une adresse : le serveur seulement');
select throws_ok($$select public.rattacher_invite('nouvelle', null, null)$$, '42501', null,
  'rattacher : le serveur seulement');
select throws_ok($$select public.creer_invitation_parent('autre')$$, '42501', null, 'genre inconnu refusé');
select throws_ok($$select public.creer_invitation_parent(null)$$, '42501', null, 'genre vide refusé');
select pg_temp.etre(:a2);
select throws_ok($$select public.creer_invitation_parent('rejoindre')$$, '42501', null,
  'un parent non propriétaire n''invite pas dans la famille');
select pg_temp.etre(:af);
select throws_ok($$select public.creer_invitation_parent('rejoindre')$$, '42501', null, 'une tablette n''invite pas');
select throws_ok($$select public.mes_invitations()$$, '42501', null, 'une tablette ne lit pas les invitations');
select pg_temp.etre(:b1);
select throws_ok($$select public.creer_invitation_parent('nouvelle')$$, '42501', null,
  'une nouvelle famille : l''administrateur seulement');

-- Rejoindre : rien n'est visible avant le « oui ».
select pg_temp.etre(:a1);
select public.creer_invitation_parent('rejoindre') as code \gset
select matches(:'code'::text, '^[ABCDEFGHJKMNPQRSTUVWXYZ2-9]{16}$', 'un code de 16 caractères');
select is(jsonb_array_length(public.mes_invitations() -> 'codes'), 1, 'le code est dans sa liste');
select is((public.mes_invitations()::text) like '%' || :'code' || '%', false, 'la liste ne redonne pas le code');
reset role;
select is((select empreinte_code from public.invitations_parents), pg_temp.empreinte(:'code'),
  'la base ne garde que l''empreinte');
select throws_ok($$update public.invitations_parents set expire_le = cree_le + interval '25 hours'$$, '23514', null,
  'pas plus de 24 heures');
set local role service_role;
select is(public.reserver_invitation(pg_temp.empreinte('FAUX')), null::jsonb, 'un code faux est refusé');
select public.reserver_invitation(pg_temp.empreinte(:'code')) ->> 'id' as inv \gset
select is(public.reserver_invitation(pg_temp.empreinte(:'code')), null, 'un code ne se réserve pas deux fois');
select public.rendre_invitation(:'inv');
select is(public.reserver_invitation(pg_temp.empreinte(:'code')) ->> 'genre', 'rejoindre', 'un code rendu ressert');
select is(public.compte_de_l_adresse('e1@EXAMPLE.test') ->> 'libre', 'true', 'compte sans famille : libre');
select is(public.compte_de_l_adresse('a2@example.test') ->> 'libre', 'false', 'déjà parent : pas libre');
select is(public.compte_de_l_adresse('tablette@example.test') ->> 'libre', 'false', 'tablette : pas libre');
select is(public.compte_de_l_adresse('e4@example.test') ->> 'confirme', 'false', 'adresse non vérifiée');
select is(public.compte_de_l_adresse('personne@example.test'), null, 'adresse inconnue');
select throws_ok(format('select public.rattacher_invite(%L, %L, %L)', 'rejoindre', :'inv', :b1), '23514', null,
  'un parent d''une autre famille n''est pas déplacé');
select throws_ok(format('select public.rattacher_invite(%L, %L, %L)', 'rejoindre', :'inv', :af), '23514', null,
  'une tablette ne devient pas parent');
select throws_ok(format('select public.rattacher_invite(%L, %L, %L)', 'nouvelle', :'inv', :e1), '22023', null,
  'le genre du code ne se change pas');
select public.rattacher_invite('rejoindre', :'inv', :e1);
select public.rendre_invitation(:'inv');
reset role;
select is((select count(*)::integer from public.parents where compte_id = :e1), 0, 'pas encore parent');
select isnt((select utilisee_le from public.invitations_parents), null, 'un code qui a servi ne se rend plus');
set local role authenticated;
select pg_temp.etre(:e1);
select is((select count(*)::integer from public.copies), 0, 'avant le oui : aucune copie');
select throws_ok(format('select public.confirmer_parent(%L)', :'inv'), '42501', null, 'l''invité ne se confirme pas');
select pg_temp.etre(:b1);
select throws_ok(format('select public.confirmer_parent(%L)', :'inv'), '42501', null, 'une autre famille non plus');
select throws_ok(format('select public.annuler_invitation(%L)', :'inv'), '42501', null, 'ni n''annule');
select is(public.mes_invitations() -> 'demandes', '[]'::jsonb, 'ni ne voit la demande');
select pg_temp.etre(:a2);
select is(public.mes_invitations() -> 'demandes', '[]'::jsonb, 'l''autre parent ne voit pas l''adresse');
select pg_temp.etre(:a1);
select is(public.mes_invitations() -> 'demandes' -> 0 ->> 'email', 'E1@example.test', 'le créateur voit l''adresse');
select public.confirmer_parent(:'inv');
select is(public.mes_invitations() -> 'demandes', '[]'::jsonb, 'confirmée, la demande disparaît');
select pg_temp.etre(:e1);
select is((select count(*)::integer from public.copies), 1, 'après le oui : la copie se lit');
reset role;
select is((select role from public.parents where compte_id = :e1), 'parent', 'jamais propriétaire');

-- Adresse non vérifiée, refus, droit perdu, expiration, essais.
set local role authenticated;
select pg_temp.etre(:a1);
select public.creer_invitation_parent('rejoindre') as code \gset
set local role service_role;
select public.reserver_invitation(pg_temp.empreinte(:'code')) ->> 'id' as inv \gset
select public.rattacher_invite('rejoindre', :'inv', :e4);
set local role authenticated;
select throws_ok(format('select public.confirmer_parent(%L)', :'inv'), '42501', null, 'adresse non vérifiée : refusé');
select public.annuler_invitation(:'inv');
select throws_ok(format('select public.confirmer_parent(%L)', :'inv'), '42501', null, 'refusée : plus de confirmation');
select public.creer_invitation_parent('rejoindre') as code \gset
reset role;
update public.invitations_parents set essais = 5 where empreinte_code = pg_temp.empreinte(:'code');
select is(public.reserver_invitation(pg_temp.empreinte(:'code')), null, 'sixième adresse refusée');
update public.invitations_parents set essais = 0, cree_le = now() - interval '2 days', expire_le = now() - interval '1 day'
where empreinte_code = pg_temp.empreinte(:'code');
select is(public.reserver_invitation(pg_temp.empreinte(:'code')), null, 'code expiré refusé');
update public.invitations_parents set cree_le = now(), expire_le = now() + interval '1 hour'
where empreinte_code = pg_temp.empreinte(:'code');
update public.parents set role = case compte_id when :a2 then 'proprietaire' else 'parent' end
where famille_id = 'fa000000-0000-0000-0000-000000000000';
select is(public.reserver_invitation(pg_temp.empreinte(:'code')), null, 'l''invitant n''est plus propriétaire : refusé');
update public.parents set role = case compte_id when :a1 then 'proprietaire' else 'parent' end
where famille_id = 'fa000000-0000-0000-0000-000000000000';

-- Limites.
set local role authenticated;
select pg_temp.etre(:a1);
select public.creer_invitation_parent('nouvelle') as neuve \gset
select public.creer_invitation_parent('nouvelle') as autre \gset
select throws_ok($$select public.creer_invitation_parent('rejoindre')$$, '23514', 'trop de codes', 'trois codes au plus');

-- Une nouvelle famille : sans accord, avec son propriétaire, et rien des autres.
set local role service_role;
select public.reserver_invitation(pg_temp.empreinte(:'neuve')) ->> 'id' as inv \gset
select public.rattacher_invite('nouvelle', :'inv', :e2);
reset role;
select is((select role from public.parents where compte_id = :e2), 'proprietaire', 'propriétaire de sa famille');
select is((select f.consentement_le from public.familles f join public.parents p on p.famille_id = f.id
  where p.compte_id = :e2), null, 'l''accord reste à donner');
set local role authenticated;
select pg_temp.etre(:e2);
select is((select count(*)::integer from public.copies), 0, 'elle ne voit aucun enfant');
select throws_ok($$select public.creer_invitation_parent('rejoindre')$$, '42501', null, 'pas d''invitation sans accord');

-- Un code de grande famille ouvre un compte et une famille vide, sans entrer dans la grande famille.
select pg_temp.etre(:b1);
select public.creer_code_grande_famille(null, 'Amis', 'Chez B') as grand \gset
set local role service_role;
select public.reserver_invitation(pg_temp.empreinte(:'grand')) as prise \gset
select is(:'prise'::jsonb ->> 'genre', 'grande', 'le code de grande famille est reconnu');
select public.rattacher_invite('grande', (:'prise'::jsonb ->> 'id')::uuid, :e3);
reset role;
select is((select role from public.parents where compte_id = :e3), 'proprietaire', 'sa propre famille');
select is((select count(*)::integer from public.grande_famille_membres), 1, 'aucune entrée sans demande');

-- Dix familles pendant la bêta.
insert into public.familles (creee_le) select now() from generate_series(1, 6);
select is(public.reserver_invitation(pg_temp.empreinte(:'grand')), null, 'dix familles : le code ne crée plus de compte');
set local role authenticated;
select pg_temp.etre(:a1);
select throws_ok($$select public.creer_invitation_parent('nouvelle')$$, '23514', 'plus de place', 'ni nouveau code');

-- Un code de tablette ne vaut rien ici, et inversement.
select public.creer_code() as tablette \gset
set local role service_role;
select is(public.reserver_invitation(pg_temp.empreinte(:'tablette')), null, 'un code de tablette n''invite personne');
select is(public.consommer_invitation(pg_temp.empreinte(:'autre')), null, 'un code de parent ne relie pas une tablette');

-- Le retrait de l'accord annule les invitations de la famille.
set local role authenticated;
select pg_temp.etre(:a1);
select public.demander_retrait();
reset role;
select is((select count(*)::integer from public.invitations_parents
  where famille_id = 'fa000000-0000-0000-0000-000000000000' and confirmee_le is null), 0, 'invitations annulées');

select * from finish();
rollback;
