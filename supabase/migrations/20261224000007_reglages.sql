-- Les listes d'un enfant (récompenses, habitudes, bonnes actions), modifiables sur sa tablette ET sur le téléphone des
-- parents : docs/securite/conception-synchro-reglages.md, sections 3, 6 et 7. Une ligne par élément.
-- Les motifs de malus sont une seule liste pour toute la famille : leur enfant_gid vaut toujours « FAMILLE ».

-- Ce que l'application sait lire, et rien d'autre : t et a (noms), k (clé d'origine), c (étoiles ou pièces),
-- ic ou i (dessin), o (ordre dans la liste).
create function private.reglage_valide(p_genre text, p_contenu jsonb) returns boolean
language sql immutable set search_path = '' as $$
  select coalesce(
    case
      when jsonb_typeof(p_contenu) <> 'object' then false
      when p_contenu - array['t', 'a', 'k', 'c', 'ic', 'i', 'o'] <> '{}'::jsonb then false
      when exists (
        select 1 from jsonb_each(p_contenu) e
        where jsonb_typeof(e.value) <> case when e.key in ('c', 'o') then 'number' else 'string' end
      ) then false
      when p_contenu ->> 'c' !~ '^[0-9]{1,3}$' then false
      when p_contenu ? 'o' and p_contenu ->> 'o' !~ '^[0-9]{1,4}$' then false
      else
        (p_contenu ->> 'c')::integer between 1 and (case when p_genre = 'recompense' then 200 else 20 end)
        and char_length(p_contenu ->> 't') <= (case when p_genre = 'motif' then 50 else 60 end)
        and char_length(coalesce(p_contenu ->> 'a', '')) <= (case when p_genre = 'motif' then 50 else 60 end)
        and coalesce(p_contenu ->> 'k', '') ~ '^[a-z]{0,20}$'
        and coalesce(p_contenu ->> 'ic', '') ~ '^[a-z]{0,12}$'
        and char_length(coalesce(p_contenu ->> 'i', '')) <= 8
    end,
    false)
$$;
revoke all on function private.reglage_valide(text, jsonb) from public;
grant execute on function private.reglage_valide(text, jsonb) to authenticated, service_role;
grant usage on schema private to service_role;

create table public.reglages (
  famille_id uuid not null references public.familles on delete cascade,
  enfant_gid text not null check (enfant_gid ~ '^[A-Za-z0-9]{4,40}$'),
  genre text not null check (genre in ('recompense', 'habitude', 'bonne_action', 'motif')),
  -- l'identifiant de l'application (r1, ha1…), jamais réattribué
  local_id text not null check (local_id ~ '^[A-Za-z0-9]{1,40}$'),
  contenu jsonb not null,
  -- faux : supprimé. La ligne reste, pour que l'autre appareil l'apprenne.
  actif boolean not null default true,
  version integer not null default 1,
  modifie_le timestamptz not null default now(),
  modifie_depuis text not null default 'parent' check (modifie_depuis in ('parent', 'tablette')),
  modifie_par uuid,
  primary key (famille_id, enfant_gid, genre, local_id),
  constraint reglages_famille_check check ((genre = 'motif') = (enfant_gid = 'FAMILLE')),
  constraint reglages_contenu_check check (private.reglage_valide(genre, contenu))
);

-- La version, la date et l'auteur sont posés par le serveur. Deux ajouts simultanés ne dépassent pas la limite :
-- le second attend le premier (verrou), puis compte.
create function private.preparer_reglage() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  limite constant integer := case new.genre when 'recompense' then 30 when 'habitude' then 8 else 12 end;
begin
  new.modifie_le := now();
  new.modifie_par := (select auth.uid());
  new.modifie_depuis := case when private.appareil_courant() is null then 'parent' else 'tablette' end;
  new.version := case when tg_op = 'INSERT' then 1 else old.version + 1 end;
  if new.actif and (tg_op = 'INSERT' or not old.actif) then
    perform pg_advisory_xact_lock(hashtextextended(
      concat_ws('/', 'reglages', new.famille_id, new.enfant_gid, new.genre), 0));
    if (
      select count(*) from public.reglages r
      where r.famille_id = new.famille_id and r.enfant_gid = new.enfant_gid and r.genre = new.genre
        and r.actif and r.local_id <> new.local_id
    ) >= limite then
      raise exception 'liste pleine' using errcode = '23514';
    end if;
  end if;
  return new;
end
$$;
create trigger reglages_prepares before insert or update on public.reglages
  for each row execute function private.preparer_reglage();

-- Après une demande de retrait, un parent ne remet plus rien en ligne (les tablettes, elles, sont déjà retirées).
create function private.famille_en_accord() returns uuid
language sql stable security definer set search_path = '' as $$
  select f.id from public.familles f
  where f.id = private.famille_du_parent() and f.consentement_le is not null and f.retrait_demande_le is null
$$;
revoke all on function private.preparer_reglage(), private.famille_en_accord() from public;
grant execute on function private.famille_en_accord() to authenticated;

-- Personne n'efface de ligne : supprimer, c'est « actif = faux ». Seuls le contenu et cet état se modifient.
revoke all on public.reglages from anon, authenticated;
grant all on public.reglages to service_role;
grant select (famille_id, enfant_gid, genre, local_id, contenu, actif, version, modifie_le, modifie_depuis)
  on public.reglages to authenticated;
grant insert (famille_id, enfant_gid, genre, local_id, contenu, actif) on public.reglages to authenticated;
grant update (contenu, actif) on public.reglages to authenticated;

-- Les listes qu'une tablette lit et écrit : celles de ses enfants, et celle de la famille.
create function private.listes_de_l_appareil() returns setof text
language sql stable security definer set search_path = '' as $$
  select g from private.enfants_de_l_appareil() g
  union all
  select 'FAMILLE' where exists (select 1 from private.enfants_de_l_appareil())
$$;
revoke all on function private.listes_de_l_appareil() from public;
grant execute on function private.listes_de_l_appareil() to authenticated;

alter table public.reglages enable row level security;

create policy reglages_lire on public.reglages for select to authenticated
  using (
    famille_id = (select private.famille_du_parent())
    or (
      famille_id = (select private.famille_de_l_appareil())
      and enfant_gid in (select private.listes_de_l_appareil())
    )
  );
create policy reglages_creer on public.reglages for insert to authenticated
  with check (
    famille_id = (select private.famille_en_accord())
    or (
      famille_id = (select private.famille_de_l_appareil())
      and enfant_gid in (select private.listes_de_l_appareil())
    )
  );
create policy reglages_modifier on public.reglages for update to authenticated
  using (
    famille_id = (select private.famille_en_accord())
    or (
      famille_id = (select private.famille_de_l_appareil())
      and enfant_gid in (select private.listes_de_l_appareil())
    )
  )
  with check (
    famille_id = (select private.famille_en_accord())
    or (
      famille_id = (select private.famille_de_l_appareil())
      and enfant_gid in (select private.listes_de_l_appareil())
    )
  );
