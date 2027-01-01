-- Données INVENTÉES pour essayer l'export et la restauration (essai.mjs). Base locale jetable seulement.
-- Trois familles, six comptes avec mot de passe, des sessions, un administrateur, et une grosse copie.
begin;
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data,
    raw_user_meta_data, created_at, updated_at)
  select '00000000-0000-0000-0000-000000000000', (repeat(l, 8) || '-0000-0000-0000-0000000000' || l || n)::uuid,
    'authenticated', 'authenticated', l || n || '@example.test',
    extensions.crypt('mot-de-passe-invente-' || l || n, extensions.gen_salt('bf', 4)), now(),
    '{"provider":"email","providers":["email"]}', jsonb_build_object('nom', 'أسرة ' || l), now(), now()
  from unnest(array['a', 'b', 'c']) l, unnest(array['1', 'f']) n;
insert into auth.identities (provider_id, user_id, identity_data, provider, created_at, updated_at)
  select id::text, id, jsonb_build_object('sub', id, 'email', email), 'email', now(), now() from auth.users;
insert into auth.sessions (id, user_id, created_at, updated_at)
  select gen_random_uuid(), id, now(), now() from auth.users;
insert into auth.refresh_tokens (instance_id, token, user_id, revoked, created_at, updated_at, session_id)
  select '00000000-0000-0000-0000-000000000000', 'jeton-invente-' || s.id, s.user_id::text, false, now(), now(), s.id
  from auth.sessions s;

-- la famille C a retiré son accord il y a 8 jours : elle est à effacer, mais jamais par une base restaurée
insert into public.familles (id, consentement_version, consentement_le, consentement_par, retrait_demande_le)
  select ('f' || l || '000000-0000-0000-0000-000000000000')::uuid, '2027-01-b', now(),
    (repeat(l, 8) || '-0000-0000-0000-0000000000' || l || '1')::uuid,
    case when l = 'c' then now() - interval '8 days' end from unnest(array['a', 'b', 'c']) l;
insert into public.parents (famille_id, compte_id, role)
  select id, consentement_par, 'proprietaire' from public.familles;
insert into public.appareils (id, famille_id, compte_id, nom, relie_par)
  select ('d' || substr(f.id::text, 2))::uuid, f.id,
    (left(f.consentement_par::text, 35) || 'f')::uuid, 'Tablette du salon', f.consentement_par
  from public.familles f;
insert into public.appareil_enfants (appareil_id, famille_id, enfant_gid)
  select a.id, a.famille_id, 'enfant' || upper(substr(a.id::text, 2, 1)) || n
  from public.appareils a, unnest(array['1', '2']) n;
insert into public.invitations (famille_id, empreinte_code, cree_par)
  select id, encode(extensions.digest(id::text, 'sha256'), 'hex'), consentement_par from public.familles;

-- des textes qui cassent facilement : arabe, émoji, guillemets, retours à la ligne, barres obliques inverses
insert into public.copies (famille_id, enfant_gid, contenu, version_format, appareil_id)
  select e.famille_id, e.enfant_gid,
    jsonb_build_object('nom', 'Enfant inventé', 'note', E'سورة الحشر 🌸 "guillemets" l''apostrophe\n\\x41\t;--$$',
      'jours', (select jsonb_object_agg('j' || i, md5(i::text || e.enfant_gid)) from generate_series(1, 200) i)),
    4, e.appareil_id
  from public.appareil_enfants e;
update public.copies set contenu = contenu || jsonb_build_object('gros',
    (select string_agg(md5(i::text), '') from generate_series(1, 15000) i))
  where enfant_gid = 'enfantA1';
insert into public.demandes (id, famille_id, enfant_gid, type, decision, cible_id, pieces, cree_par)
  select gen_random_uuid(), p.famille_id, 'enfant' || upper(substr(p.famille_id::text, 2, 1)) || '1', 'action',
    'accepter', 'ba' || i, 3, p.compte_id from public.parents p, generate_series(1, 4) i;
insert into public.participants (famille_id, enfant_gid, contenu)
  select famille_id, enfant_gid, '{"p":{"n":"Inventé"},"j":{}}' from public.appareil_enfants;
insert into public.grandes_familles (id, creee_par, nom)
  values ('90000000-0000-0000-0000-000000000000', 'fa000000-0000-0000-0000-000000000000', 'أبناء العم');
insert into public.grande_famille_membres (famille_id, grande_famille_id, nom, accepte_le)
  select id, '90000000-0000-0000-0000-000000000000', 'Famille ' || substr(id::text, 2, 1), now() from public.familles;
insert into public.partages (famille_id, enfant_gid, grande_famille_id)
  select famille_id, enfant_gid, '90000000-0000-0000-0000-000000000000' from public.participants;
insert into public.defis (id, famille_id, contenu, u, grande_famille_id)
  select 'defi' || i, 'fa000000-0000-0000-0000-000000000000', '{"k":["enfantA1","enfantB1"]}', i,
    '90000000-0000-0000-0000-000000000000' from generate_series(1, 5) i;
insert into public.malus_notes (famille_id, enfant_gid, id, contenu, u)
  select famille_id, enfant_gid, 'malus1', '{"v":2}', 1 from public.appareil_enfants;
insert into public.decors (id, nom_fr, nom_ar, phrase_fr, phrase_ar, debut, fin, couleur_haut, couleur_bas, dessins)
  values ('essai', 'Essai', 'تجربة', 'Bon essai', 'تجربة موفقة', '2027-01-01', '2027-01-31', '#112233', '#445566',
    array['a', 'b', 'c']);
insert into private.administrateurs (compte_id) select id from auth.users where email = 'a1@example.test';
commit;
