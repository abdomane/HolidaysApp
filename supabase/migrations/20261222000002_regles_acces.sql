-- Règles d'accès (RLS), droits et déclencheurs des 7 tables.
-- Trois sortes de visiteurs : « anon » (la clé publique seule : rien), « authenticated » (un parent ou une tablette,
-- que les règles distinguent) et « service_role » (les fonctions du serveur, jamais dans l'application).

-- Fonctions internes, hors de l'API : elles disent qui est le compte connecté.
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

create function private.famille_du_parent() returns uuid
language sql stable security definer set search_path = '' as $$
  select p.famille_id from public.parents p where p.compte_id = (select auth.uid())
$$;

create function private.est_proprietaire() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.parents p where p.compte_id = (select auth.uid()) and p.role = 'proprietaire'
  )
$$;

-- Une tablette retirée n'est plus une tablette : toutes les règles ci-dessous lui ferment la porte aussitôt.
create function private.appareil_courant() returns uuid
language sql stable security definer set search_path = '' as $$
  select a.id from public.appareils a where a.compte_id = (select auth.uid()) and a.retire_le is null
$$;

create function private.famille_de_l_appareil() returns uuid
language sql stable security definer set search_path = '' as $$
  select a.famille_id from public.appareils a where a.compte_id = (select auth.uid()) and a.retire_le is null
$$;

create function private.enfants_de_l_appareil() returns setof text
language sql stable security definer set search_path = '' as $$
  select e.enfant_gid from public.appareil_enfants e where e.appareil_id = private.appareil_courant()
$$;

revoke all on all functions in schema private from public;
grant execute on function
  private.famille_du_parent(),
  private.est_proprietaire(),
  private.appareil_courant(),
  private.famille_de_l_appareil(),
  private.enfants_de_l_appareil()
to authenticated;

-- Déclencheurs : les dates et les auteurs sont posés par le serveur, jamais crus sur parole.
create function private.dater_consentement() returns trigger
language plpgsql set search_path = '' as $$
begin
  if (select auth.uid()) is not null then
    new.consentement_le := now();
    new.consentement_par := (select auth.uid());
  end if;
  return new;
end
$$;
create trigger familles_consentement before update on public.familles
  for each row execute function private.dater_consentement();

create function private.garder_un_proprietaire() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.familles f where f.id = old.famille_id)
    and not exists (
      select 1 from public.parents p where p.famille_id = old.famille_id and p.role = 'proprietaire'
    )
  then
    raise exception 'une famille garde au moins un propriétaire' using errcode = '23514';
  end if;
  return null;
end
$$;
create constraint trigger parents_un_proprietaire after update or delete on public.parents
  deferrable initially deferred for each row execute function private.garder_un_proprietaire();

create function private.retirer_appareil() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if old.retire_le is not null then
    new.retire_le := old.retire_le;
  elsif new.retire_le is not null then
    new.retire_le := now();
    delete from public.appareil_enfants e where e.appareil_id = new.id;
  end if;
  return new;
end
$$;
create trigger appareils_retrait before update of retire_le on public.appareils
  for each row execute function private.retirer_appareil();

create function private.dater_copie() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.maj_le := now();
  update public.appareils a set vu_le = now() where a.id = new.appareil_id;
  return new;
end
$$;
create trigger copies_datees before insert or update on public.copies
  for each row execute function private.dater_copie();

create function private.preparer_demande() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is not null then
    new.cree_par := (select auth.uid());
    new.cree_le := now();
    new.expire_le := now() + interval '7 days';
  end if;
  -- une demande périmée et restée sans réponse ne doit pas empêcher d'en faire une nouvelle
  update public.demandes d set statut = 'annulee'
  where d.famille_id = new.famille_id and d.enfant_gid = new.enfant_gid and d.type = new.type
    and d.cible_id = new.cible_id and d.statut = 'en_attente' and d.expire_le < now() and d.id <> new.id;
  return new;
end
$$;
create trigger demandes_preparees before insert on public.demandes
  for each row execute function private.preparer_demande();

-- La tablette répond (« appliquee » ou « impossible »), le parent annule : rien d'autre, et une seule fois.
create function private.controler_demande() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is null then
    return new;
  end if;
  -- la même réponse renvoyée (réseau coupé) ne change rien
  if new.statut = old.statut then
    return old;
  end if;
  if old.statut <> 'en_attente' then
    raise exception 'demande déjà traitée' using errcode = '23514';
  end if;
  if private.appareil_courant() is not null then
    if new.statut not in ('appliquee', 'impossible') then
      raise exception 'une tablette ne peut que répondre à une demande' using errcode = '42501';
    end if;
  elsif new.statut <> 'annulee' then
    raise exception 'un parent ne peut qu''annuler une demande' using errcode = '42501';
  end if;
  new.traitee_le := now();
  return new;
end
$$;
create trigger demandes_controlees before update on public.demandes
  for each row execute function private.controler_demande();

-- Le serveur brûle un code d'appairage en une seule opération : deux essais simultanés n'en réussissent qu'un.
create function public.consommer_invitation(p_empreinte text) returns uuid
language sql security invoker set search_path = '' as $$
  update public.invitations i set utilisee_le = now()
  where i.empreinte_code = p_empreinte and i.utilisee_le is null and i.expire_le > now()
  returning i.famille_id
$$;
revoke all on function public.consommer_invitation(text) from public, anon, authenticated;
grant execute on function public.consommer_invitation(text) to service_role;

-- Droits : on retire tout, puis on rend le minimum, colonne par colonne quand il le faut.
revoke all on
  public.familles, public.parents, public.appareils, public.appareil_enfants,
  public.invitations, public.copies, public.demandes
from anon, authenticated;

grant all on
  public.familles, public.parents, public.appareils, public.appareil_enfants,
  public.invitations, public.copies, public.demandes
to service_role;

grant select, delete on public.familles to authenticated;
grant update (consentement_version) on public.familles to authenticated;
-- ajouter un parent se fait à la main pour la phase familiale (décision 3) : pas de droit « insert »
grant select, delete on public.parents to authenticated;
grant update (role) on public.parents to authenticated;
grant select on public.appareils to authenticated;
grant update (retire_le) on public.appareils to authenticated;
grant select on public.appareil_enfants to authenticated;
grant select, delete on public.copies to authenticated;
grant insert (famille_id, enfant_gid, contenu, version_format, appareil_id) on public.copies to authenticated;
grant update (famille_id, enfant_gid, contenu, version_format, appareil_id) on public.copies to authenticated;
grant select on public.demandes to authenticated;
grant insert (id, famille_id, enfant_gid, type, decision, cible_id, pieces) on public.demandes to authenticated;
grant update (statut) on public.demandes to authenticated;

alter table public.familles enable row level security;
alter table public.parents enable row level security;
alter table public.appareils enable row level security;
alter table public.appareil_enfants enable row level security;
-- aucune règle pour « invitations » : personne ne la lit ni ne l'écrit en direct
alter table public.invitations enable row level security;
alter table public.copies enable row level security;
alter table public.demandes enable row level security;

create policy familles_lire on public.familles for select to authenticated
  using (id = (select private.famille_du_parent()));
create policy familles_modifier on public.familles for update to authenticated
  using (id = (select private.famille_du_parent()) and (select private.est_proprietaire()))
  with check (id = (select private.famille_du_parent()) and (select private.est_proprietaire()));
create policy familles_supprimer on public.familles for delete to authenticated
  using (id = (select private.famille_du_parent()) and (select private.est_proprietaire()));

create policy parents_lire on public.parents for select to authenticated
  using (famille_id = (select private.famille_du_parent()));
create policy parents_modifier on public.parents for update to authenticated
  using (famille_id = (select private.famille_du_parent()) and (select private.est_proprietaire()))
  with check (famille_id = (select private.famille_du_parent()));
create policy parents_retirer on public.parents for delete to authenticated
  using (famille_id = (select private.famille_du_parent()) and (select private.est_proprietaire()));

create policy appareils_lire on public.appareils for select to authenticated
  using (famille_id = (select private.famille_du_parent()) or id = (select private.appareil_courant()));
create policy appareils_retirer on public.appareils for update to authenticated
  using (famille_id = (select private.famille_du_parent()))
  with check (famille_id = (select private.famille_du_parent()));

create policy appareil_enfants_lire on public.appareil_enfants for select to authenticated
  using (
    famille_id = (select private.famille_du_parent()) or appareil_id = (select private.appareil_courant())
  );

create policy copies_lire on public.copies for select to authenticated
  using (
    famille_id = (select private.famille_du_parent())
    or (
      famille_id = (select private.famille_de_l_appareil())
      and enfant_gid in (select private.enfants_de_l_appareil())
    )
  );
create policy copies_creer on public.copies for insert to authenticated
  with check (
    appareil_id = (select private.appareil_courant())
    and famille_id = (select private.famille_de_l_appareil())
    and enfant_gid in (select private.enfants_de_l_appareil())
  );
create policy copies_remplacer on public.copies for update to authenticated
  using (
    famille_id = (select private.famille_de_l_appareil())
    and enfant_gid in (select private.enfants_de_l_appareil())
  )
  with check (
    appareil_id = (select private.appareil_courant())
    and famille_id = (select private.famille_de_l_appareil())
    and enfant_gid in (select private.enfants_de_l_appareil())
  );
create policy copies_supprimer on public.copies for delete to authenticated
  using (famille_id = (select private.famille_du_parent()));

create policy demandes_lire on public.demandes for select to authenticated
  using (
    famille_id = (select private.famille_du_parent())
    or (
      famille_id = (select private.famille_de_l_appareil())
      and enfant_gid in (select private.enfants_de_l_appareil())
    )
  );
create policy demandes_creer on public.demandes for insert to authenticated
  with check (famille_id = (select private.famille_du_parent()));
create policy demandes_repondre on public.demandes for update to authenticated
  using (
    famille_id = (select private.famille_du_parent())
    or (
      famille_id = (select private.famille_de_l_appareil())
      and enfant_gid in (select private.enfants_de_l_appareil())
    )
  )
  with check (
    famille_id = (select private.famille_du_parent())
    or (
      famille_id = (select private.famille_de_l_appareil())
      and enfant_gid in (select private.enfants_de_l_appareil())
    )
  );
