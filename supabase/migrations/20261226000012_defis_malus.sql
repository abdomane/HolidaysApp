-- Les défis et les malus notés, partagés entre les tablettes reliées : ce que faisait Firebase.
-- Un malus reste dans la famille. Un défi se voit dans une autre famille seulement si un de ses enfants partagés y
-- participe. Tout passe par echanger_famille() : personne ne lit ni n'écrit ces tables en direct.

create table public.defis (
  id text primary key check (id ~ '^[A-Za-z0-9]{4,40}$'),
  famille_id uuid not null references public.familles on delete cascade,
  contenu jsonb not null check (jsonb_typeof(contenu) = 'object' and octet_length(contenu::text) <= 8192),
  -- l'heure du dernier changement sur la tablette : le plus récent gagne
  u bigint not null
);
create index on public.defis (famille_id);

create table public.malus_notes (
  famille_id uuid not null references public.familles on delete cascade,
  enfant_gid text not null check (enfant_gid ~ '^[A-Za-z0-9]{4,40}$'),
  id text not null check (id ~ '^[A-Za-z0-9]{4,40}$'),
  contenu jsonb not null check (jsonb_typeof(contenu) = 'object' and octet_length(contenu::text) <= 2048),
  u bigint not null,
  primary key (famille_id, enfant_gid, id)
);

revoke all on public.defis, public.malus_notes from anon, authenticated;
grant all on public.defis, public.malus_notes to service_role;
alter table public.defis enable row level security;
alter table public.malus_notes enable row level security;

-- L'heure écrite par la tablette, bornée : une horloge en avance ne bloque pas les changements suivants.
create function private.heure_de(p_contenu jsonb) returns bigint
language sql stable set search_path = '' as $$
  select least(
    case when p_contenu ->> 'u' ~ '^[0-9]{1,15}$' then (p_contenu ->> 'u')::bigint else 0 end,
    (extract(epoch from now()) * 1000)::bigint + 60000)
$$;

-- Les enfants que cette famille peut voir : les siens (« famille » vrai) et ceux partagés avec elle.
create function private.enfants_visibles(p_famille uuid)
returns table (enfant_gid text, contenu jsonb, famille boolean)
language sql stable security definer set search_path = '' as $$
  select p.enfant_gid, p.contenu, true from public.participants p where p.famille_id = p_famille
  union all
  select p.enfant_gid, p.contenu, false
  from public.grande_famille_membres m join public.participants p on p.famille_id = m.famille_id
  where m.grande_famille_id = private.grande_famille_de(p_famille) and m.famille_id <> p_famille
    and private.grande_famille_de(m.famille_id) is not null and p.partage
$$;
revoke all on function private.heure_de(jsonb), private.enfants_visibles(uuid) from public;

-- Un enfant s'en va : ses scores, ses malus et sa place dans les défis de sa famille. Un défi sans enfant est vidé, et
-- marqué supprimé pour les tablettes qui l'ont encore.
create function private.oublier_participant(p_famille uuid, p_gid text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.participants p where p.famille_id = p_famille and p.enfant_gid = p_gid;
  delete from public.malus_notes n where n.famille_id = p_famille and n.enfant_gid = p_gid;
  update public.defis d set
    contenu = case when jsonb_array_length((d.contenu -> 'k') - p_gid) = 0 then '{"k": [], "x": 1}'
      else jsonb_set(d.contenu, '{k}', (d.contenu -> 'k') - p_gid) end,
    u = greatest(d.u + 1, (extract(epoch from now()) * 1000)::bigint)
  where d.famille_id = p_famille and jsonb_typeof(d.contenu -> 'k') = 'array' and d.contenu -> 'k' ? p_gid;
end
$$;
revoke all on function private.oublier_participant(uuid, text) from public;

-- La tablette envoie ce qui a changé chez elle et reçoit tout ce qu'elle peut voir, d'un seul bloc.
-- p_envoi : {enfants: {gid: {p, j}}, defis: {id: défi}, malus: {gid: {id: malus}}, retires: [gid]}. Ce qu'elle n'a pas
-- le droit d'écrire est ignoré ; la réponse lui rend alors la vraie version.
create function public.echanger_famille(p_envoi jsonb default '{}') returns jsonb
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
      select jsonb_object_agg(d.id, d.contenu || jsonb_build_object('u', d.u, 'au', d.famille_id <> famille))
      from public.defis d
      where d.famille_id = famille or (
        d.famille_id in (
          select m.famille_id from public.grande_famille_membres m
          where m.grande_famille_id = private.grande_famille_de(famille)
            and private.grande_famille_de(m.famille_id) is not null)
        and exists (
          select 1 from public.participants p
          where p.famille_id = famille and p.partage and d.contenu -> 'k' ? p.enfant_gid)
      )), '{}'),
    'malus', coalesce((
      select jsonb_object_agg(x.enfant_gid, x.notes) from (
        select n.enfant_gid, jsonb_object_agg(n.id, n.contenu || jsonb_build_object('u', n.u)) as notes
        from public.malus_notes n where n.famille_id = famille group by n.enfant_gid) x), '{}'));
end
$$;
revoke all on function public.echanger_famille(jsonb) from public, anon;
grant execute on function public.echanger_famille(jsonb) to authenticated;

-- Effacer un enfant (migration 8) efface aussi ses scores, ses malus et sa place dans les défis.
create function private.effacer_participant() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform private.oublier_participant(old.famille_id, old.enfant_gid);
  return null;
end
$$;
create trigger copies_effacees after delete on public.copies
  for each row execute function private.effacer_participant();
revoke all on function private.effacer_participant() from public;
