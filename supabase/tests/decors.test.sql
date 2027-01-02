-- Les décors : lus par tous à travers une seule fonction, modifiés par l'administrateur seulement. Données fabriquées.
begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

insert into auth.users (id, email) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'administrateur@example.test'),
  ('aaaaaaaa-0000-0000-0000-000000000002', 'parent@example.test');
insert into private.administrateurs (compte_id) values ('aaaaaaaa-0000-0000-0000-000000000001');
insert into public.familles (id) values ('fa000000-0000-0000-0000-000000000000');
insert into public.parents (famille_id, compte_id, role) values
  ('fa000000-0000-0000-0000-000000000000', 'aaaaaaaa-0000-0000-0000-000000000002', 'proprietaire');

-- L'administrateur
set local role authenticated;
set local request.jwt.claims = '{"sub":"aaaaaaaa-0000-0000-0000-000000000001","role":"authenticated","aal":"aal2"}';
select ok(public.je_suis_administrateur(), 'l''administrateur est reconnu');
select lives_ok($$insert into public.decors
  (id, nom_fr, nom_ar, phrase_fr, phrase_ar, debut, fin, couleur_haut, couleur_bas, dessins, photo) values
  ('ete', 'Été', 'الصيف', 'Bel été !', 'صيف سعيد!', '2027-07-01', '2027-08-31', '#B4530A', '#93400A',
   '{soleil,flower,tree}', null),
  ('aid', 'Aïd', 'العيد', 'Aïd moubarak !', 'عيد مبارك!', '2027-07-10', '2027-07-12', '#0F7E60', '#08604A',
   '{lune,star,gift}', 'data:image/webp;base64,UklGRg==')$$, 'il ajoute des décors');
select throws_ok($$update public.decors set fin = '2027-06-01' where id = 'ete'$$, '23514', null, 'fin avant début');
select throws_ok($$update public.decors set couleur_bas = 'red;x' where id = 'ete'$$, '23514', null, 'couleur invalide');
select throws_ok($$update public.decors set id = 'auto' where id = 'ete'$$, '23514', null, 'nom réservé');
select throws_ok(
  $$update public.decors set photo = 'https://exemple.test/x.png' where id = 'ete'$$,
  '23514', null, 'la photo n''est jamais une adresse');
select throws_ok(
  $$update public.decors set photo = 'data:image/webp;base64,' || repeat('A', 90000) where id = 'ete'$$,
  '23514', null, 'photo trop lourde');
select throws_ok('select * from private.administrateurs', '42501', null, 'même lui ne lit pas la liste des comptes');

-- Un parent : ni lecture directe, ni écriture, ni promotion
set local request.jwt.claims = '{"sub":"aaaaaaaa-0000-0000-0000-000000000002","role":"authenticated"}';
select ok(not public.je_suis_administrateur(), 'un parent propriétaire n''est pas administrateur');
select is_empty('select * from public.decors', 'un parent ne lit pas la table');
select is_empty($$update public.decors set nom_fr = 'x' returning 1$$, 'un parent ne modifie rien');
select is_empty('delete from public.decors returning 1', 'un parent n''efface rien');
select throws_ok($$insert into public.decors
  (id, nom_fr, nom_ar, phrase_fr, phrase_ar, debut, fin, couleur_haut, couleur_bas, dessins)
  values ('x1', 'x', 'x', 'x', 'x', '2027-01-01', '2027-01-02', '#000000', '#000000', '{a,b,c}')$$,
  '42501', null, 'un parent n''ajoute rien');
select throws_ok(
  $$insert into private.administrateurs values ('aaaaaaaa-0000-0000-0000-000000000002')$$,
  '42501', null, 'un parent ne se nomme pas administrateur');

-- Une tablette non reliée : la clé publique seule
reset role;
set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
select throws_ok('select * from public.decors', '42501', null, 'sans compte : pas de lecture directe');
select throws_ok('select public.je_suis_administrateur()', '42501', null, 'sans compte : question refusée');
select is(public.decors_publies() #>> '{decors,0,id}', 'aid', 'sans compte : les décors, le plus court devant');
select is(jsonb_array_length(public.decors_publies() -> 'decors'), 2, 'les deux décors');
select ok(not (public.decors_publies() -> 'decors' -> 0 ? 'modifie_le'), 'rien d''autre que le décor');
select is(
  public.decors_publies(public.decors_publies() ->> 'empreinte') - 'empreinte', '{}'::jsonb,
  'rien de neuf : les décors ne repartent pas');

-- Une modification change l'empreinte
reset role;
create temp table avant as select public.decors_publies() ->> 'empreinte' as e;
update public.decors set phrase_fr = 'Bonnes vacances !' where id = 'ete';
select isnt(public.decors_publies() ->> 'empreinte', (select e from avant), 'une modification est vue');

select * from finish();
rollback;
