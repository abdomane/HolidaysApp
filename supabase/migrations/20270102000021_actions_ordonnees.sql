-- Les envois d'une tablette et les décisions d'un parent se font l'un après l'autre.
-- L'ordre des verrous est le même partout, pour que deux actions ne s'attendent jamais l'une l'autre :
--   1. la ligne de la famille : partagée pour un envoi, seule pour une décision (effacer, retirer, relier) ;
--   2. ses tablettes ; 3. les enfants des tablettes ; 4. les copies, les défis, les listes.
-- Après l'attente, chaque droit est relu : la requête, elle, garde ce qu'elle a vu à son début.

-- Avant la première ligne touchée. Le serveur et l'effacement de la nuit n'ont pas de famille ici : ils la prennent
-- eux-mêmes.
create function private.attendre_la_famille() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  famille constant uuid := coalesce(private.famille_de_l_appareil(), private.famille_du_parent());
begin
  if tg_op = 'DELETE' or tg_table_name = 'appareils' then
    perform 1 from public.familles f where f.id = famille for no key update;
  else
    perform 1 from public.familles f where f.id = famille for share;
  end if;
  return null;
end
$$;
create trigger copies_en_ordre before insert or update or delete on public.copies
  for each statement execute function private.attendre_la_famille();
create trigger appareils_en_ordre before update of retire_le on public.appareils
  for each statement execute function private.attendre_la_famille();
create trigger demandes_en_ordre before insert on public.demandes
  for each statement execute function private.attendre_la_famille();
create trigger reglages_en_ordre before insert on public.reglages
  for each statement execute function private.attendre_la_famille();

-- Comme à la migration 2. En plus, la tablette, son enfant et l'accord de la famille sont relus.
create or replace function private.dater_copie() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  compte constant uuid := (select auth.uid());
begin
  new.maj_le := now();
  update public.appareils a set vu_le = now()
  where a.id = new.appareil_id and (compte is null or (
    a.compte_id = compte and a.famille_id = new.famille_id and a.retire_le is null
    and exists (
      select 1 from public.appareil_enfants e where e.appareil_id = a.id and e.enfant_gid = new.enfant_gid)
    and exists (
      select 1 from public.familles f
      where f.id = a.famille_id and f.consentement_le is not null and f.retrait_demande_le is null)));
  if not found and compte is not null then
    raise exception 'cette tablette ne suit pas cet enfant' using errcode = '42501';
  end if;
  return new;
end
$$;

-- Une réponse ou un élément de liste ne se crée que pour un enfant encore suivi : mêmes droits que les règles d'accès
-- (migration 8), relus.
create function private.revoir_l_enfant() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is not null
    and new.enfant_gid not in (select private.listes_de_l_appareil() union all select private.listes_suivies()) then
    raise exception 'enfant inconnu' using errcode = '42501';
  end if;
  return new;
end
$$;
create trigger demandes_enfant before insert on public.demandes
  for each row execute function private.revoir_l_enfant();
create trigger reglages_enfant before insert on public.reglages
  for each row execute function private.revoir_l_enfant();

-- Comme à la migration 8, après les envois en cours. Les défis et les malus de l'enfant partent même s'il n'a jamais eu
-- de copie (migration 12 : le déclencheur des copies ne suffit pas).
create or replace function public.effacer_enfant(p_gid text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  famille uuid := private.famille_du_parent();
  tablette uuid;
begin
  if famille is null then
    raise exception 'réservé à un parent' using errcode = '42501';
  end if;
  perform 1 from public.familles f where f.id = famille for no key update;
  perform 1 from public.appareils a where a.famille_id = famille order by a.id for no key update;
  -- la liaison d'abord : la tablette perd ses droits sur cet enfant
  delete from public.appareil_enfants e where e.famille_id = famille and e.enfant_gid = p_gid
  returning e.appareil_id into tablette;
  delete from public.copies c where c.famille_id = famille and c.enfant_gid = p_gid;
  perform private.oublier_participant(famille, p_gid);
  delete from public.demandes d where d.famille_id = famille and d.enfant_gid = p_gid;
  delete from public.reglages r where r.famille_id = famille and r.enfant_gid = p_gid;
  -- plus aucun enfant en ligne : la liste commune des malus part aussi
  if not exists (select 1 from public.copies c where c.famille_id = famille)
    and not exists (select 1 from public.appareil_enfants e where e.famille_id = famille) then
    delete from public.reglages r where r.famille_id = famille;
  end if;
  -- une tablette qui ne suit plus aucun enfant est retirée
  update public.appareils a set retire_le = now()
  where a.id = tablette and a.retire_le is null
    and not exists (select 1 from public.appareil_enfants e where e.appareil_id = a.id);
end
$$;

-- Comme à la migration 3, avec l'accord de la famille en plus. L'invitation est lue après l'attente.
create or replace function public.relier_appareil(p_empreinte text, p_compte uuid, p_nom text, p_enfants text[])
returns uuid
language plpgsql security invoker set search_path = '' as $$
declare
  invitation record;
  appareil uuid;
begin
  perform 1 from public.familles f
  where f.id = (select i.famille_id from public.invitations i where i.empreinte_code = p_empreinte)
  for no key update;
  select i.famille_id, i.cree_par into invitation
  from public.invitations i join public.familles f on f.id = i.famille_id
  where i.empreinte_code = p_empreinte and i.utilisee_le is not null
    and f.consentement_le is not null and f.retrait_demande_le is null;
  if not found or coalesce(cardinality(p_enfants), 0) not between 1 and 8 then
    raise exception 'liaison refusée' using errcode = '22023';
  end if;
  perform 1 from public.appareils a where a.famille_id = invitation.famille_id order by a.id for no key update;
  insert into public.appareils (famille_id, compte_id, nom, relie_par)
  values (invitation.famille_id, p_compte, p_nom, invitation.cree_par)
  returning id into appareil;
  -- un enfant n'a qu'une tablette active : la précédente le perd
  delete from public.appareil_enfants e
  where e.famille_id = invitation.famille_id and e.enfant_gid = any (p_enfants);
  insert into public.appareil_enfants (appareil_id, famille_id, enfant_gid)
  select appareil, invitation.famille_id, gid from unnest(p_enfants) gid;
  return appareil;
end
$$;

-- Comme à la migration 15 : seul le début change, jusqu'au verrou de l'échange.
create or replace function public.echanger_famille(p_envoi jsonb default '{}') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  famille uuid := private.famille_de_l_appareil();
begin
  if famille is null then
    raise exception 'réservé à une tablette reliée' using errcode = '42501';
  end if;
  if octet_length(p_envoi::text) > 1048576 then
    raise exception 'envoi trop grand' using errcode = '22023';
  end if;
  perform 1 from public.familles f
  where f.id = famille and f.consentement_le is not null and f.retrait_demande_le is null
  for share;
  if not found or private.famille_de_l_appareil() is null then
    raise exception 'réservé à une tablette reliée' using errcode = '42501';
  end if;
  -- une tablette à la fois par famille : les limites ci-dessous comptent juste
  perform pg_advisory_xact_lock(hashtextextended(concat_ws('/', 'echange', famille), 0));

  insert into public.participants as p (famille_id, enfant_gid, contenu)
  select famille, e.key, e.value from jsonb_each(coalesce(p_envoi -> 'enfants', '{}')) e
  where e.key in (select private.enfants_de_l_appareil())
  on conflict (famille_id, enfant_gid) do update set contenu = excluded.contenu, maj_le = now()
  where p.contenu is distinct from excluded.contenu;

  insert into public.defis as d (id, famille_id, contenu, u)
  select e.key, famille, e.value, private.heure_de(e.value)
  from jsonb_each(coalesce(p_envoi -> 'defis', '{}')) e
  on conflict (id) do update set contenu = excluded.contenu, u = excluded.u
  where d.famille_id = famille and excluded.u > d.u;

  insert into public.malus_notes as n (famille_id, enfant_gid, id, contenu, u)
  select famille, g.key, e.key, e.value, private.heure_de(e.value)
  from jsonb_each(coalesce(p_envoi -> 'malus', '{}')) g cross join lateral jsonb_each(g.value) e
  where g.key in (select p.enfant_gid from public.participants p where p.famille_id = famille)
  on conflict (famille_id, enfant_gid, id) do update set contenu = excluded.contenu, u = excluded.u
  where excluded.u > n.u;

  -- un profil supprimé sur la tablette quitte les défis ; sa copie en ligne ne s'efface que du téléphone d'un parent
  perform private.oublier_participant(famille, e.gid)
  from jsonb_array_elements_text(coalesce(p_envoi -> 'retires', '[]')) as e (gid)
  where e.gid in (select private.enfants_de_l_appareil());

  if (select count(*) from public.defis d where d.famille_id = famille) > 500
    or (select count(*) from public.malus_notes n where n.famille_id = famille) > 5000 then
    raise exception 'liste pleine' using errcode = '23514';
  end if;

  return jsonb_build_object(
    -- « fa » : un enfant de la famille, à qui on peut donner un malus
    'enfants', coalesce((
      select jsonb_object_agg(v.enfant_gid, v.contenu || jsonb_build_object('fa', v.famille) order by v.famille)
      from private.enfants_visibles(famille) v), '{}'),
    -- « au » : le défi d'une autre famille, qui se lit sans se modifier
    'defis', coalesce((
      select jsonb_object_agg(d.id, d.contenu || jsonb_build_object('u', d.u, 'au', d.autre))
      from private.defis_visibles(famille) d), '{}'),
    'malus', coalesce((
      select jsonb_object_agg(x.enfant_gid, x.notes) from (
        select n.enfant_gid, jsonb_object_agg(n.id, n.contenu || jsonb_build_object('u', n.u)) as notes
        from public.malus_notes n where n.famille_id = famille group by n.enfant_gid) x), '{}'));
end
$$;

revoke all on function private.attendre_la_famille(), private.revoir_l_enfant() from public;
