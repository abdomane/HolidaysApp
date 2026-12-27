-- Inviter un parent sans script SQL (docs/securite/conception-invitations.md). Un code de 16 caractères :
--   « rejoindre » : l'autre parent des mêmes enfants ; il ne voit rien avant le « oui » du créateur du code ;
--   « nouvelle »  : une famille sans lien ; seul un administrateur en crée.
-- Un code de grande famille (migration 11) ouvre aussi un compte et une famille vide à qui n'en a pas.
-- Le compte est créé par la fonction du serveur « accepter-invitation ». Personne ne lit ni n'écrit la table en direct.

create table public.invitations_parents (
  id uuid primary key default gen_random_uuid(),
  genre text not null check (genre in ('rejoindre', 'nouvelle')),
  famille_id uuid references public.familles on delete cascade,
  -- empreinte SHA-256 du code, jamais le code
  empreinte_code text not null unique check (empreinte_code ~ '^[0-9a-f]{64}$'),
  cree_par uuid not null references auth.users on delete cascade,
  cree_le timestamptz not null default now(),
  expire_le timestamptz not null default now() + interval '24 hours',
  -- adresses essayées avec ce code
  essais integer not null default 0 check (essais between 0 and 5),
  utilisee_le timestamptz,
  compte_id uuid references auth.users on delete set null,
  confirmee_le timestamptz,
  check (expire_le <= cree_le + interval '24 hours'),
  check ((genre = 'rejoindre') = (famille_id is not null))
);
create index on public.invitations_parents (famille_id);
create index on public.invitations_parents (cree_par);
create index on public.invitations_parents (compte_id);
revoke all on public.invitations_parents from anon, authenticated;
grant all on public.invitations_parents to service_role;
alter table public.invitations_parents enable row level security;

-- Comptes créés avec un code de grande famille : comptés à part des demandes d'entrée.
alter table public.codes_grande_famille
  add column comptes integer not null default 0 check (comptes between 0 and 10);

-- La bêta reste petite, même si chaque parent peut inviter.
create function private.places_de_famille() returns integer
language sql stable security definer set search_path = '' as $$
  select 10 - (select count(*) from public.familles)::integer
    - (select count(*) from public.invitations_parents i
       where i.genre = 'nouvelle' and i.compte_id is null and i.expire_le > now())::integer
$$;

-- L'invitant a-t-il encore le droit qu'il avait en créant le code ?
create function private.invitation_permise(p_genre text, p_famille uuid, p_par uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select case p_genre
    when 'nouvelle' then exists (select 1 from private.administrateurs a where a.compte_id = p_par)
    else exists (
      select 1 from public.parents p join public.familles f on f.id = p.famille_id
      where p.compte_id = p_par and p.famille_id = p_famille and p.role = 'proprietaire'
        and f.consentement_le is not null and f.retrait_demande_le is null)
    end
$$;

create function public.creer_invitation_parent(p_genre text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  alphabet constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  moi uuid := (select auth.uid());
  famille uuid := case when p_genre = 'rejoindre' then private.famille_du_parent() end;
  code text := '';
  octet integer;
begin
  if p_genre is null or p_genre not in ('rejoindre', 'nouvelle')
    or not private.invitation_permise(p_genre, famille, moi) then
    raise exception 'invitation non permise' using errcode = '42501';
  end if;
  -- deux créations en même temps ne dépassent pas les limites
  perform pg_advisory_xact_lock(hashtext('invitations_parents'));
  delete from public.invitations_parents i where i.cree_le < now() - interval '30 days';
  if (
    select count(*) from public.invitations_parents i
    where i.cree_par = moi and i.utilisee_le is null and i.expire_le > now()
  ) >= 3 then
    raise exception 'trop de codes' using errcode = '23514';
  end if;
  if p_genre = 'rejoindre' and (
    select count(*) from public.parents p where p.famille_id = famille
  ) >= 4 then
    raise exception 'famille pleine' using errcode = '23514';
  end if;
  if p_genre = 'nouvelle' and private.places_de_famille() < 1 then
    raise exception 'plus de place' using errcode = '23514';
  end if;
  while length(code) < 16 loop
    octet := get_byte(extensions.gen_random_bytes(1), 0);
    -- comme creer_code : au-delà de 248, certains caractères seraient plus probables
    if octet < 248 then
      code := code || substr(alphabet, octet % 31 + 1, 1);
    end if;
  end loop;
  insert into public.invitations_parents (genre, famille_id, empreinte_code, cree_par)
  values (p_genre, famille, encode(sha256(convert_to(code, 'UTF8')), 'hex'), moi);
  return code;
end
$$;

-- Ce que l'écran du parent montre. L'adresse n'apparaît que pour une personne à confirmer.
create function public.mes_invitations() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  moi uuid := (select auth.uid());
  famille uuid := private.famille_du_parent();
begin
  if famille is null then
    raise exception 'réservé à un parent' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'rejoindre', private.invitation_permise('rejoindre', famille, moi),
    'nouvelle', private.invitation_permise('nouvelle', null, moi),
    'codes', coalesce((
      select jsonb_agg(jsonb_build_object('id', i.id, 'genre', i.genre, 'fin', i.expire_le) order by i.cree_le)
      from public.invitations_parents i
      where i.cree_par = moi and i.utilisee_le is null and i.expire_le > now()), '[]'),
    'demandes', coalesce((
      select jsonb_agg(jsonb_build_object('id', i.id, 'email', u.email,
        'verifiee', u.email_confirmed_at is not null, 'le', i.utilisee_le) order by i.utilisee_le)
      from public.invitations_parents i join auth.users u on u.id = i.compte_id
      where i.cree_par = moi and i.genre = 'rejoindre' and i.confirmee_le is null), '[]'));
end
$$;

-- Annuler un code, ou refuser la personne qui l'a utilisé.
create function public.annuler_invitation(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.invitations_parents i
  where i.id = p_id and i.cree_par = (select auth.uid()) and i.confirmee_le is null
    and (i.genre = 'rejoindre' or i.compte_id is null);
  if not found then
    raise exception 'invitation introuvable' using errcode = '42501';
  end if;
end
$$;

-- Le créateur du code dit oui : la personne entre dans la famille, avec le rôle « parent ».
create function public.confirmer_parent(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  moi uuid := (select auth.uid());
  lue record;
begin
  perform pg_advisory_xact_lock(hashtext('invitations_parents'));
  select i.id, i.famille_id, i.compte_id into lue
  from public.invitations_parents i join auth.users u on u.id = i.compte_id
  where i.id = p_id and i.cree_par = moi and i.genre = 'rejoindre' and i.confirmee_le is null
    and u.email_confirmed_at is not null
    and private.invitation_permise('rejoindre', i.famille_id, moi);
  if not found then
    raise exception 'invitation introuvable' using errcode = '42501';
  end if;
  if exists (select 1 from public.parents p where p.compte_id = lue.compte_id) then
    raise exception 'déjà rattaché' using errcode = '23514';
  end if;
  if (select count(*) from public.parents p where p.famille_id = lue.famille_id) >= 4 then
    raise exception 'famille pleine' using errcode = '23514';
  end if;
  insert into public.parents (famille_id, compte_id, role) values (lue.famille_id, lue.compte_id, 'parent');
  update public.invitations_parents i set confirmee_le = now() where i.id = lue.id;
end
$$;

-- Retirer l'accord annule aussi les invitations de la famille.
create function private.annuler_invitations_au_retrait() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.invitations_parents i where i.famille_id = new.id and i.confirmee_le is null;
  return null;
end
$$;
create trigger familles_retrait_invitations after update of retrait_demande_le on public.familles
  for each row when (old.retrait_demande_le is null and new.retrait_demande_le is not null)
  execute function private.annuler_invitations_au_retrait();

-- ——— Pour la fonction du serveur seulement ———

-- Prend le code, une seule fois. Rien si le code est faux, expiré, épuisé, ou si l'invitant a perdu son droit.
-- Renvoie {genre, id} ; genre « grande » pour un code de grande famille.
create function public.reserver_invitation(p_empreinte text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  prise record;
begin
  update public.invitations_parents i set utilisee_le = now(), essais = i.essais + 1
  where i.empreinte_code = p_empreinte and i.utilisee_le is null and i.expire_le > now() and i.essais < 5
    and private.invitation_permise(i.genre, i.famille_id, i.cree_par)
  returning i.id, i.genre into prise;
  if found then
    return jsonb_build_object('genre', prise.genre, 'id', prise.id);
  end if;
  perform pg_advisory_xact_lock(hashtext('invitations_parents'));
  update public.codes_grande_famille c set comptes = c.comptes + 1
  where c.empreinte_code = p_empreinte and c.expire_le > now() and c.comptes < 10
    and private.grande_famille_de(c.famille_id) = c.grande_famille_id
    and private.places_de_famille() > 0
  returning c.id, 'grande' as genre into prise;
  if found then
    return jsonb_build_object('genre', prise.genre, 'id', prise.id);
  end if;
  return null;
end
$$;

-- Le compte n'a pas pu être créé : le code resservira, dans la limite des essais.
create function public.rendre_invitation(p_id uuid) returns void
language sql security definer set search_path = '' as $$
  update public.invitations_parents i set utilisee_le = null where i.id = p_id and i.compte_id is null
$$;

-- Le compte d'une adresse, s'il existe : {id, libre, confirme}. Libre : ni parent d'une famille, ni tablette.
create function public.compte_de_l_adresse(p_email text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', u.id, 'confirme', u.email_confirmed_at is not null,
    'libre', not exists (select 1 from public.parents p where p.compte_id = u.id)
      and not exists (select 1 from public.appareils a where a.compte_id = u.id))
  from auth.users u where lower(u.email) = lower(p_email) limit 1
$$;

-- La famille et le rôle viennent du code, jamais de la demande.
create function public.rattacher_invite(p_genre text, p_id uuid, p_compte uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  famille uuid;
begin
  if exists (select 1 from public.parents p where p.compte_id = p_compte)
    or exists (select 1 from public.appareils a where a.compte_id = p_compte) then
    raise exception 'déjà rattaché' using errcode = '23514';
  end if;
  if p_genre = 'grande' then
    perform 1 from public.codes_grande_famille c where c.id = p_id;
  else
    update public.invitations_parents i set compte_id = p_compte
    where i.id = p_id and i.genre = p_genre and i.utilisee_le is not null and i.compte_id is null;
  end if;
  if not found then
    raise exception 'invitation introuvable' using errcode = '22023';
  end if;
  if p_genre = 'rejoindre' then
    return;
  end if;
  perform pg_advisory_xact_lock(hashtext('invitations_parents'));
  if (select count(*) from public.familles) >= 10 then
    raise exception 'plus de place' using errcode = '23514';
  end if;
  insert into public.familles default values returning id into famille;
  insert into public.parents (famille_id, compte_id, role) values (famille, p_compte, 'proprietaire');
end
$$;

revoke all on function private.places_de_famille(), private.invitation_permise(text, uuid, uuid),
  private.annuler_invitations_au_retrait() from public;
revoke all on function public.creer_invitation_parent(text), public.mes_invitations(),
  public.annuler_invitation(uuid), public.confirmer_parent(uuid), public.reserver_invitation(text),
  public.rendre_invitation(uuid), public.compte_de_l_adresse(text), public.rattacher_invite(text, uuid, uuid)
  from public, anon, authenticated;
grant execute on function public.creer_invitation_parent(text), public.mes_invitations(),
  public.annuler_invitation(uuid), public.confirmer_parent(uuid) to authenticated;
grant execute on function public.reserver_invitation(text), public.rendre_invitation(uuid),
  public.compte_de_l_adresse(text), public.rattacher_invite(text, uuid, uuid) to service_role;
