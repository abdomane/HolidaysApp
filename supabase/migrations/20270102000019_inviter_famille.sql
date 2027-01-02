-- Inviter une famille depuis la page de l'administrateur (docs/securite/conception-inviter-famille.md). Il tape une
-- adresse ; la fonction du serveur « inviter-famille » crée le compte et envoie le lien. Ici : les droits, les limites, la
-- liste d'attente et l'annulation. Chaque geste demande un code vérifié (migration 18), contrôlé par la base elle-même.
--
-- Une invitation est une ligne de invitations_parents (migration 13), de genre « nouvelle », dont personne ne connaît le
-- code. utilisee_le : le dernier envoi. essais : le nombre d'envois, 5 au plus. compte_id : vide pendant l'envoi.

-- « Inviter une nouvelle famille » quitte le téléphone : au mot de passe seul, la base refuse d'en créer le code et dit
-- au téléphone de cacher le bouton. Sans session, c'est le serveur qui demande si l'invitant a encore son droit : un code
-- déjà donné sert jusqu'à sa fin. Comme dans la migration 13 : seule la branche « nouvelle » change.
create or replace function private.invitation_permise(p_genre text, p_famille uuid, p_par uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select case p_genre
    when 'nouvelle' then exists (select 1 from private.administrateurs a where a.compte_id = p_par)
      and ((select auth.uid()) is null or private.administrateur_confirme())
    else exists (
      select 1 from public.parents p join public.familles f on f.id = p.famille_id
      where p.compte_id = p_par and p.famille_id = p_famille and p.role = 'proprietaire'
        and f.consentement_le is not null and f.retrait_demande_le is null)
    end
$$;

-- Un envoi, une ligne, sans adresse. À part des invitations : annuler puis recommencer ne remet pas le compte à zéro.
create table private.envois_famille (
  id bigint generated always as identity primary key,
  le timestamptz not null default now()
);
alter table private.envois_famille enable row level security;
revoke all on private.envois_famille from public, anon, authenticated, service_role;

create function private.envois_restants() returns integer
language sql stable security definer set search_path = '' as $$
  select greatest(0, 10 - (
    select count(*) from private.envois_famille e where e.le > now() - interval '24 hours')::integer)
$$;

create function private.compter_envoi() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if private.envois_restants() < 1 then
    raise exception 'trop d''envois' using errcode = '23514';
  end if;
  delete from private.envois_famille e where e.le < now() - interval '24 hours';
  insert into private.envois_famille default values;
end
$$;

-- Ce que l'écran montre : les invitations en attente, jamais les familles déjà entrées.
create function public.familles_invitees() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.administrateur_confirme() then
    raise exception 'réservé à l''administrateur' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'places', greatest(0, private.places_de_famille()),
    'envois', private.envois_restants(),
    'invitations', coalesce((
      select jsonb_agg(jsonb_build_object('id', i.id, 'email', u.email, 'le', i.utilisee_le)
        order by i.utilisee_le, i.id)
      from public.invitations_parents i join auth.users u on u.id = i.compte_id
      where i.genre = 'nouvelle' and u.email_confirmed_at is null), '[]'));
end
$$;

-- Avant l'envoi : le droit, l'adresse, les limites, et une place réservée. Rend le numéro de l'invitation.
create function public.preparer_famille_invitee(p_email text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  adresse constant text := lower(btrim(p_email));
  neuve uuid;
begin
  if not private.administrateur_confirme() then
    raise exception 'réservé à l''administrateur' using errcode = '42501';
  end if;
  if (length(adresse) <= 254 and adresse ~ '^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$'
    and adresse not like '%@tablettes.invalid') is not true then
    raise exception 'adresse refusée' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(hashtext('invitations_parents'));
  -- un envoi à la fois : un double appui n'envoie pas deux messages. Au-delà de 5 minutes, il a été interrompu.
  delete from public.invitations_parents i
  where i.genre = 'nouvelle' and i.compte_id is null and i.utilisee_le <= now() - interval '5 minutes';
  if exists (
    select 1 from public.invitations_parents i
    where i.genre = 'nouvelle' and i.compte_id is null and i.utilisee_le is not null
  ) then
    raise exception 'envoi en cours' using errcode = '23514';
  end if;
  if exists (
    select 1 from public.invitations_parents i join auth.users u on u.id = i.compte_id
    where lower(u.email) = adresse and i.genre = 'nouvelle' and u.email_confirmed_at is null
  ) then
    raise exception 'déjà invitée' using errcode = '23514';
  end if;
  -- Aucun compte existant n'est rattaché. Une seule exception : celui qu'un envoi interrompu a laissé, jamais ouvert, sans
  -- famille, et que personne d'autre n'attend.
  if exists (
    select 1 from auth.users u
    where lower(u.email) = adresse and (
      u.email_confirmed_at is not null or u.phone_confirmed_at is not null or u.last_sign_in_at is not null
      or exists (select 1 from public.parents p where p.compte_id = u.id)
      or exists (select 1 from public.appareils a where a.compte_id = u.id)
      or exists (select 1 from private.administrateurs a where a.compte_id = u.id)
      or exists (select 1 from public.invitations_parents i where i.compte_id = u.id))
  ) then
    raise exception 'adresse connue' using errcode = '23514';
  end if;
  if private.places_de_famille() < 1 then
    raise exception 'plus de place' using errcode = '23514';
  end if;
  perform private.compter_envoi();
  insert into public.invitations_parents (genre, empreinte_code, cree_par, essais, utilisee_le)
  values ('nouvelle', encode(extensions.gen_random_bytes(32), 'hex'), (select auth.uid()), 1, now())
  returning id into neuve;
  return neuve;
end
$$;

-- Avant un renvoi : rend l'adresse. Les dates repartent de zéro : la ligne n'est pas effacée avant son compte.
create function public.preparer_renvoi_famille(p_id uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare
  lue record;
begin
  if not private.administrateur_confirme() then
    raise exception 'réservé à l''administrateur' using errcode = '42501';
  end if;
  perform pg_advisory_xact_lock(hashtext('invitations_parents'));
  select i.id, i.essais, i.utilisee_le, u.email, u.email_confirmed_at into lue
  from public.invitations_parents i join auth.users u on u.id = i.compte_id
  where i.id = p_id and i.genre = 'nouvelle';
  if not found then
    raise exception 'invitation introuvable' using errcode = '23514';
  elsif lue.email_confirmed_at is not null then
    raise exception 'déjà acceptée' using errcode = '23514';
  elsif lue.essais >= 5 then
    raise exception 'trop de renvois' using errcode = '23514';
  elsif lue.utilisee_le > now() - interval '5 minutes' then
    raise exception 'trop tôt' using errcode = '23514';
  end if;
  perform private.compter_envoi();
  update public.invitations_parents i
  set essais = i.essais + 1, utilisee_le = now(), cree_le = now(), expire_le = now() + interval '24 hours'
  where i.id = lue.id;
  return lue.email;
end
$$;

-- Annuler : le lien ne vaut plus rien, le compte et sa famille vide disparaissent. Jamais un compte confirmé, ni une
-- famille qui a un accord, des données ou un autre parent. Sert aussi au serveur, après un envoi raté.
create function public.annuler_famille_invitee(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  compte uuid;
  famille uuid;
begin
  if not private.administrateur_confirme() then
    raise exception 'réservé à l''administrateur' using errcode = '42501';
  end if;
  perform pg_advisory_xact_lock(hashtext('invitations_parents'));
  select i.compte_id into compte from public.invitations_parents i
  where i.id = p_id and i.genre = 'nouvelle' and i.utilisee_le is not null;
  if not found then
    raise exception 'invitation introuvable' using errcode = '23514';
  end if;
  if compte is not null then
    -- le compte est pris et relu : une adresse confirmée à cet instant gagne
    perform 1 from auth.users u
    where u.id = compte and u.email_confirmed_at is null and u.phone_confirmed_at is null
      and u.last_sign_in_at is null
    for update;
    if not found then
      raise exception 'déjà acceptée' using errcode = '23514';
    end if;
    select p.famille_id into famille from public.parents p where p.compte_id = compte;
    perform 1 from public.familles f where f.id = famille for update;
    if exists (select 1 from public.familles f where f.id = famille and f.consentement_le is not null)
      or exists (select 1 from public.parents p where p.famille_id = famille and p.compte_id <> compte)
      or exists (select 1 from public.appareils a where a.compte_id = compte)
      or exists (select 1 from private.administrateurs a where a.compte_id = compte)
      or private.donnees_en_ligne(famille) > 0 then
      raise exception 'famille utilisée' using errcode = '23514';
    end if;
    -- la famille d'abord : la base refuse une famille sans propriétaire
    delete from public.familles f where f.id = famille;
    delete from auth.users u where u.id = compte;
  end if;
  delete from public.invitations_parents i where i.id = p_id;
end
$$;

revoke all on function private.envois_restants(), private.compter_envoi() from public, anon, authenticated, service_role;
revoke all on function public.familles_invitees(), public.preparer_famille_invitee(text),
  public.preparer_renvoi_famille(uuid), public.annuler_famille_invitee(uuid) from public, anon, authenticated;
grant execute on function public.familles_invitees(), public.preparer_famille_invitee(text),
  public.preparer_renvoi_famille(uuid), public.annuler_famille_invitee(uuid) to authenticated;
