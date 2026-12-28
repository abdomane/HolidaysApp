-- Plusieurs groupes par famille (docs/securite/conception-plusieurs-groupes.md). Les tables gardent leur nom : une
-- « grande famille » est ce que l'application appelle un groupe. Un enfant se partage groupe par groupe, un défi
-- appartient à un seul groupe ou à la famille, et un groupe ne voit rien des autres.
-- Les défis se créent maintenant sur le téléphone du parent : creer_defi(), clore_defi(), supprimer_defi().

alter table public.grandes_familles
  -- vide pour un groupe d'avant cette migration, jusqu'à ce que sa famille créatrice le nomme
  add column nom text not null default '' check (char_length(nom) <= 40);

alter table public.grande_famille_membres drop constraint grande_famille_membres_pkey;
alter table public.grande_famille_membres add primary key (famille_id, grande_famille_id);

-- Partir d'un groupe, ou effacer l'enfant, arrête le partage.
create table public.partages (
  famille_id uuid not null,
  enfant_gid text not null,
  grande_famille_id uuid not null,
  primary key (famille_id, enfant_gid, grande_famille_id),
  foreign key (famille_id, enfant_gid) references public.participants on delete cascade,
  foreign key (famille_id, grande_famille_id) references public.grande_famille_membres on delete cascade
);
create index on public.partages (famille_id, grande_famille_id);
create index on public.partages (grande_famille_id);
revoke all on public.partages from anon, authenticated;
grant all on public.partages to service_role;
alter table public.partages enable row level security;

insert into public.partages (famille_id, enfant_gid, grande_famille_id)
select p.famille_id, p.enfant_gid, m.grande_famille_id
from public.participants p join public.grande_famille_membres m on m.famille_id = p.famille_id
where p.partage;

-- vide : un défi de la famille
alter table public.defis
  add column grande_famille_id uuid references public.grandes_familles on delete set null;
create index on public.defis (grande_famille_id);
update public.defis d set grande_famille_id = m.grande_famille_id
from public.grande_famille_membres m
where m.famille_id = d.famille_id and m.accepte_le is not null and jsonb_typeof(d.contenu -> 'k') = 'array'
  and exists (
    select 1 from jsonb_array_elements_text(d.contenu -> 'k') as k (gid)
    where not exists (
      select 1 from public.participants p where p.famille_id = d.famille_id and p.enfant_gid = k.gid));

-- Cette famille est-elle acceptée dans ce groupe, son accord toujours en cours ?
create function private.membre_de(p_famille uuid, p_groupe uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.grande_famille_membres m join public.familles f on f.id = m.famille_id
    where m.famille_id = p_famille and m.grande_famille_id = p_groupe and m.accepte_le is not null
      and f.consentement_le is not null and f.retrait_demande_le is null)
$$;

-- Quitter un groupe : le partage s'y arrête tout de suite. Un groupe sans famille acceptée disparaît.
create function private.sortir_du_groupe(p_famille uuid, p_groupe uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.codes_grande_famille c where c.famille_id = p_famille and c.grande_famille_id = p_groupe;
  delete from public.grande_famille_membres m where m.famille_id = p_famille and m.grande_famille_id = p_groupe;
  delete from public.grandes_familles g where g.id = p_groupe
    and not exists (
      select 1 from public.grande_famille_membres m where m.grande_famille_id = g.id and m.accepte_le is not null);
end
$$;

-- Accord retiré ou compte supprimé (migrations 11 et 14) : la famille quitte tous ses groupes.
create or replace function private.sortir_de_grande_famille(p_famille uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  groupe uuid;
begin
  for groupe in select m.grande_famille_id from public.grande_famille_membres m where m.famille_id = p_famille loop
    perform private.sortir_du_groupe(p_famille, groupe);
  end loop;
end
$$;

-- Comme à la migration 14, mais seule la demande qui attendait ce parent tombe.
create or replace function private.oublier_codes_du_parent() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  attente record;
begin
  for attente in
    select m.famille_id, m.grande_famille_id
    from public.grande_famille_membres m join public.codes_grande_famille c on c.id = m.code_id
    where c.cree_par = old.compte_id and m.accepte_le is null
  loop
    perform private.sortir_du_groupe(attente.famille_id, attente.grande_famille_id);
  end loop;
  delete from public.codes_grande_famille c where c.cree_par = old.compte_id;
  delete from public.invitations i where i.cree_par = old.compte_id and i.utilisee_le is null;
  delete from public.invitations_parents i where i.cree_par = old.compte_id and i.confirmee_le is null;
  return null;
end
$$;

-- Les fonctions d'un seul groupe laissent la place à celles qui disent lequel.
drop function public.creer_code_grande_famille(text);
drop function public.repondre_grande_famille(uuid, boolean);
drop function public.quitter_grande_famille();
drop function public.retirer_de_grande_famille(uuid);
drop function public.partager_enfant(text, boolean);
drop function public.ma_grande_famille();

-- Un code de 16 caractères : 7 jours, 10 demandes. Sans p_groupe, il crée le groupe p_nom_groupe, où cette famille
-- s'appelle p_nom.
create function public.creer_code_grande_famille(
  p_groupe uuid default null, p_nom_groupe text default null, p_nom text default null
) returns text
language plpgsql security definer set search_path = '' as $$
declare
  alphabet constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  famille uuid := private.famille_en_accord();
  groupe uuid := p_groupe;
  code text := '';
  octet integer;
begin
  if famille is null then
    raise exception 'accord des parents attendu' using errcode = '42501';
  end if;
  -- les deux parents en même temps ne dépassent pas les limites
  perform 1 from public.familles f where f.id = famille for update;
  if groupe is null then
    if (select count(*) from public.grande_famille_membres m where m.famille_id = famille) >= 5 then
      raise exception 'trop de groupes' using errcode = '23514';
    end if;
    if coalesce(btrim(p_nom_groupe), '') = '' then
      raise exception 'nom du groupe attendu' using errcode = '22023';
    end if;
    insert into public.grandes_familles (creee_par, nom) values (famille, btrim(p_nom_groupe)) returning id into groupe;
    insert into public.grande_famille_membres (famille_id, grande_famille_id, nom, demande_par, accepte_le)
    values (famille, groupe, btrim(p_nom), (select auth.uid()), now());
  elsif not private.membre_de(famille, groupe) then
    raise exception 'groupe inconnu' using errcode = '42501';
  end if;
  if (
    select count(*) from public.codes_grande_famille c
    where c.famille_id = famille and c.grande_famille_id = groupe and c.expire_le > now()
  ) >= 3 then
    raise exception 'trop de codes' using errcode = '23514';
  end if;
  while length(code) < 16 loop
    octet := get_byte(extensions.gen_random_bytes(1), 0);
    -- comme creer_code : au-delà de 248, certains caractères seraient plus probables
    if octet < 248 then
      code := code || substr(alphabet, octet % 31 + 1, 1);
    end if;
  end loop;
  insert into public.codes_grande_famille (grande_famille_id, famille_id, empreinte_code, cree_par)
  values (groupe, famille, encode(sha256(convert_to(code, 'UTF8')), 'hex'), (select auth.uid()));
  return code;
end
$$;

-- Demander à entrer. Le même refus pour un code faux, expiré, épuisé, ou dont la famille est partie.
create or replace function public.demander_grande_famille(p_code text, p_nom text, p_enfants text[] default '{}')
returns void
language plpgsql security definer set search_path = '' as $$
declare
  famille uuid := private.famille_en_accord();
  le_code record;
begin
  if famille is null then
    raise exception 'accord des parents attendu' using errcode = '42501';
  end if;
  perform 1 from public.familles f where f.id = famille for update;
  update public.codes_grande_famille c set demandes = c.demandes + 1
  where c.empreinte_code = encode(sha256(convert_to(p_code, 'UTF8')), 'hex')
    and c.expire_le > now() and c.demandes < 10
    and private.membre_de(c.famille_id, c.grande_famille_id)
  returning c.id, c.grande_famille_id into le_code;
  if not found then
    raise exception 'code refusé' using errcode = '22023';
  end if;
  if exists (
    select 1 from public.grande_famille_membres m
    where m.famille_id = famille and m.grande_famille_id = le_code.grande_famille_id and m.accepte_le is not null
  ) then
    raise exception 'déjà membre' using errcode = '23514';
  end if;
  if (
    select count(*) from public.grande_famille_membres m
    where m.famille_id = famille and m.grande_famille_id <> le_code.grande_famille_id
  ) >= 5 then
    raise exception 'trop de groupes' using errcode = '23514';
  end if;
  insert into public.grande_famille_membres (famille_id, grande_famille_id, nom, demande_par, code_id)
  values (famille, le_code.grande_famille_id, btrim(p_nom), (select auth.uid()), le_code.id)
  on conflict (famille_id, grande_famille_id) do update set nom = excluded.nom,
    demande_par = excluded.demande_par, demande_le = now(), code_id = excluded.code_id;
  delete from public.partages s where s.famille_id = famille and s.grande_famille_id = le_code.grande_famille_id;
  insert into public.partages (famille_id, enfant_gid, grande_famille_id)
  select famille, p.enfant_gid, le_code.grande_famille_id
  from public.participants p where p.famille_id = famille and p.enfant_gid = any (coalesce(p_enfants, '{}'));
end
$$;

-- Le parent qui a créé le code, et lui seul, dit oui ou non.
create function public.repondre_grande_famille(p_groupe uuid, p_famille uuid, p_oui boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  -- deux acceptations en même temps ne dépassent pas la limite
  perform 1 from public.grandes_familles g where g.id = p_groupe for update;
  if not private.membre_de(private.famille_en_accord(), p_groupe) or not exists (
    select 1 from public.grande_famille_membres m join public.codes_grande_famille c on c.id = m.code_id
    where m.famille_id = p_famille and m.grande_famille_id = p_groupe and m.accepte_le is null
      and c.cree_par = (select auth.uid())
  ) then
    raise exception 'demande introuvable' using errcode = '42501';
  end if;
  if p_oui is not true then
    perform private.sortir_du_groupe(p_famille, p_groupe);
    return;
  end if;
  if (
    select count(*) from public.grande_famille_membres m
    where m.grande_famille_id = p_groupe and m.accepte_le is not null
  ) >= 10 then
    raise exception 'grande famille pleine' using errcode = '23514';
  end if;
  update public.grande_famille_membres m set accepte_le = now()
  where m.famille_id = p_famille and m.grande_famille_id = p_groupe;
end
$$;

-- Quitter, ou reprendre sa demande.
create function public.quitter_grande_famille(p_groupe uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if private.famille_du_parent() is null then
    raise exception 'réservé à un parent' using errcode = '42501';
  end if;
  perform private.sortir_du_groupe(private.famille_du_parent(), p_groupe);
end
$$;

-- La famille qui a créé le groupe, et qui y est encore.
create function private.creatrice_de(p_famille uuid, p_groupe uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select private.membre_de(p_famille, p_groupe)
    and exists (select 1 from public.grandes_familles g where g.id = p_groupe and g.creee_par = p_famille)
$$;

create function public.retirer_de_grande_famille(p_groupe uuid, p_famille uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  famille uuid := private.famille_en_accord();
begin
  if famille is null or p_famille = famille or not private.creatrice_de(famille, p_groupe) then
    raise exception 'réservé à la famille créatrice' using errcode = '42501';
  end if;
  perform private.sortir_du_groupe(p_famille, p_groupe);
end
$$;

create function public.renommer_groupe(p_groupe uuid, p_nom text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.creatrice_de(private.famille_en_accord(), p_groupe) then
    raise exception 'réservé à la famille créatrice' using errcode = '42501';
  end if;
  if coalesce(btrim(p_nom), '') = '' then
    raise exception 'nom du groupe attendu' using errcode = '22023';
  end if;
  update public.grandes_familles g set nom = btrim(p_nom) where g.id = p_groupe;
end
$$;

-- Montrer ou cacher un enfant aux autres familles d'un groupe.
create function public.partager_enfant(p_groupe uuid, p_gid text, p_oui boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare
  famille uuid := private.famille_en_accord();
begin
  if not exists (
    select 1 from public.participants p join public.grande_famille_membres m on m.famille_id = p.famille_id
    where p.famille_id = famille and p.enfant_gid = p_gid and m.grande_famille_id = p_groupe
  ) then
    raise exception 'enfant inconnu' using errcode = '42501';
  end if;
  if p_oui then
    insert into public.partages (famille_id, enfant_gid, grande_famille_id) values (famille, p_gid, p_groupe)
    on conflict do nothing;
  else
    delete from public.partages s
    where s.famille_id = famille and s.enfant_gid = p_gid and s.grande_famille_id = p_groupe;
  end if;
end
$$;

-- Ce que l'écran du parent montre, groupe par groupe. En attente, ni le nom du groupe ni ses familles. L'adresse d'un
-- demandeur n'apparaît qu'au créateur du code.
create function public.mes_groupes() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  famille uuid := private.famille_en_accord();
begin
  if famille is null then
    raise exception 'accord des parents attendu' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'enfants', coalesce((
      select jsonb_agg(jsonb_build_object('gid', p.enfant_gid, 'nom', p.contenu -> 'p' ->> 'n') order by p.enfant_gid)
      from public.participants p where p.famille_id = famille), '[]'),
    'groupes', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', moi.grande_famille_id,
        'etat', case when moi.accepte_le is null then 'attente' else 'membre' end,
        'nom', case when moi.accepte_le is null then '' else g.nom end,
        'creatrice', moi.accepte_le is not null and g.creee_par is not distinct from famille,
        'familles', case when moi.accepte_le is null then '[]' else (
          select jsonb_agg(jsonb_build_object('id', m.famille_id, 'nom', m.nom, 'moi', m.famille_id = famille)
            order by m.accepte_le)
          from public.grande_famille_membres m
          where m.grande_famille_id = g.id and m.accepte_le is not null) end,
        'demandes', coalesce((
          select jsonb_agg(jsonb_build_object('id', m.famille_id, 'nom', m.nom, 'email', u.email, 'le', m.demande_le)
            order by m.demande_le)
          from public.grande_famille_membres m
            join public.codes_grande_famille c on c.id = m.code_id
            join auth.users u on u.id = m.demande_par
          where m.grande_famille_id = g.id and m.accepte_le is null and c.cree_par = (select auth.uid())), '[]'),
        'partages', coalesce((
          select jsonb_agg(s.enfant_gid order by s.enfant_gid) from public.partages s
          where s.famille_id = famille and s.grande_famille_id = g.id), '[]')
      ) order by moi.demande_le)
      from public.grande_famille_membres moi join public.grandes_familles g on g.id = moi.grande_famille_id
      where moi.famille_id = famille), '[]'));
end
$$;

-- Les défis que cette famille voit : les siens, et ceux d'un groupe où un de ses enfants partagés participe.
create function private.defis_visibles(p_famille uuid)
returns table (id text, contenu jsonb, u bigint, groupe uuid, autre boolean)
language sql stable security definer set search_path = '' as $$
  select d.id, d.contenu, d.u, d.grande_famille_id, d.famille_id <> p_famille
  from public.defis d
  where d.famille_id = p_famille or (
    private.membre_de(p_famille, d.grande_famille_id) and private.membre_de(d.famille_id, d.grande_famille_id)
    and exists (
      select 1 from public.partages s
      where s.famille_id = p_famille and s.grande_famille_id = d.grande_famille_id
        and d.contenu -> 'k' ? s.enfant_gid))
$$;

-- Les enfants que cette famille voit : les siens, et ceux partagés dans un groupe commun, avec ces groupes. Le détail
-- par mission (« m ») d'un enfant d'une autre famille ne sort que pour un défi visible du groupe où il est partagé :
-- sinon un groupe apprendrait ce que compte un défi d'un autre.
drop function private.enfants_visibles(uuid);
create function private.enfants_visibles(p_famille uuid)
returns table (enfant_gid text, contenu jsonb, famille boolean, groupes uuid[])
language sql stable security definer set search_path = '' as $$
  select p.enfant_gid, p.contenu, true, array(
    select s.grande_famille_id from public.partages s
    where s.famille_id = p_famille and s.enfant_gid = p.enfant_gid
      and private.membre_de(p_famille, s.grande_famille_id))
  from public.participants p where p.famille_id = p_famille
  union all
  select p.enfant_gid,
    (p.contenu - 'm') || case when jsonb_typeof(p.contenu -> 'm') = 'object' then coalesce((
      select jsonb_build_object('m', jsonb_object_agg(e.key, e.value))
      from jsonb_each(p.contenu -> 'm') e
      where exists (
        select 1 from private.defis_visibles(p_famille) d
        where d.groupe = any (communs.groupes) and d.contenu ->> 'm' = e.key and d.contenu -> 'k' ? p.enfant_gid)
      having count(*) > 0), '{}') else '{}' end,
    false, communs.groupes
  from (
    select s.famille_id, s.enfant_gid, array_agg(s.grande_famille_id) as groupes
    from public.partages s
    where s.famille_id <> p_famille and private.membre_de(p_famille, s.grande_famille_id)
      and private.membre_de(s.famille_id, s.grande_famille_id)
    group by s.famille_id, s.enfant_gid
  ) communs join public.participants p on p.famille_id = communs.famille_id and p.enfant_gid = communs.enfant_gid
$$;

-- Comme à la migration 12 : seules les deux lectures passent par les fonctions ci-dessus. Un défi envoyé par une
-- tablette (créé avant qu'elle soit reliée) reste un défi de sa famille.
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

-- Les défis, sur le téléphone du parent. « gr » : le groupe d'un défi, ou les groupes d'un enfant communs avec nous.
create function public.mes_defis() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  famille uuid := private.famille_en_accord();
begin
  if famille is null then
    raise exception 'accord des parents attendu' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'enfants', coalesce((
      select jsonb_object_agg(v.enfant_gid,
        v.contenu || jsonb_build_object('fa', v.famille, 'gr', to_jsonb(v.groupes)) order by v.famille)
      from private.enfants_visibles(famille) v), '{}'),
    'defis', coalesce((
      select jsonb_object_agg(d.id, d.contenu || jsonb_build_object('u', d.u, 'au', d.autre, 'gr', d.groupe))
      from private.defis_visibles(famille) d), '{}'));
end
$$;

-- Tous les participants viennent de la famille, ou tous sont partagés dans le groupe choisi.
create function public.creer_defi(p_id text, p_contenu jsonb, p_groupe uuid default null) returns void
language plpgsql security definer set search_path = '' as $$
declare
  famille uuid := private.famille_en_accord();
begin
  if famille is null or (p_groupe is not null and not private.membre_de(famille, p_groupe)) then
    raise exception 'groupe inconnu' using errcode = '42501';
  end if;
  if jsonb_typeof(p_contenu -> 'k') is distinct from 'array'
    or jsonb_array_length(p_contenu -> 'k') not between 2 and 8 then
    raise exception 'participants refusés' using errcode = '22023';
  end if;
  if exists (
    select 1 from jsonb_array_elements_text(p_contenu -> 'k') as k (gid)
    where not exists (
      select 1 from private.enfants_visibles(famille) v
      where v.enfant_gid = k.gid and case when p_groupe is null then v.famille else p_groupe = any (v.groupes) end)
  ) then
    raise exception 'participants refusés' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(concat_ws('/', 'echange', famille), 0));
  if (select count(*) from public.defis d where d.famille_id = famille) >= 500 then
    raise exception 'liste pleine' using errcode = '23514';
  end if;
  insert into public.defis (id, famille_id, grande_famille_id, contenu, u)
  values (p_id, famille, p_groupe, p_contenu - 'x' - 'fin', (extract(epoch from now()) * 1000)::bigint);
end
$$;

-- p_plus : ce qui s'ajoute au défi. Seule la famille qui l'a créé le change.
create function private.changer_defi(p_id text, p_plus jsonb) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.defis d set contenu = d.contenu || p_plus,
    u = greatest(d.u + 1, (extract(epoch from now()) * 1000)::bigint)
  where d.id = p_id and d.famille_id = private.famille_en_accord();
  if not found then
    raise exception 'défi inconnu' using errcode = '42501';
  end if;
end
$$;
create function public.clore_defi(p_id text, p_fin jsonb) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if jsonb_typeof(p_fin) is distinct from 'object' then
    raise exception 'résultat refusé' using errcode = '22023';
  end if;
  -- un défi déjà clos garde son premier résultat : les prix sont donnés
  if exists (
    select 1 from public.defis d where d.id = p_id and d.famille_id = private.famille_en_accord()
      and jsonb_typeof(d.contenu -> 'fin') = 'object'
  ) then
    return;
  end if;
  perform private.changer_defi(p_id, jsonb_build_object('fin', p_fin));
end
$$;
create function public.supprimer_defi(p_id text) returns void
language sql security definer set search_path = '' as $$
  select private.changer_defi(p_id, '{"x": 1}')
$$;

-- Comme à la migration 13, avec plusieurs groupes par famille.
create or replace function public.reserver_invitation(p_empreinte text) returns jsonb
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
    and private.membre_de(c.famille_id, c.grande_famille_id)
    and private.places_de_famille() > 0
  returning c.id, 'grande' as genre into prise;
  if found then
    return jsonb_build_object('genre', prise.genre, 'id', prise.id);
  end if;
  return null;
end
$$;

drop function private.grande_famille_de(uuid);
alter table public.participants drop column partage;

revoke all on function private.membre_de(uuid, uuid), private.sortir_du_groupe(uuid, uuid),
  private.creatrice_de(uuid, uuid), private.defis_visibles(uuid), private.enfants_visibles(uuid),
  private.changer_defi(text, jsonb) from public;
revoke all on function public.creer_code_grande_famille(uuid, text, text),
  public.repondre_grande_famille(uuid, uuid, boolean), public.quitter_grande_famille(uuid),
  public.retirer_de_grande_famille(uuid, uuid), public.renommer_groupe(uuid, text),
  public.partager_enfant(uuid, text, boolean), public.mes_groupes(), public.mes_defis(),
  public.creer_defi(text, jsonb, uuid), public.clore_defi(text, jsonb), public.supprimer_defi(text)
  from public, anon;
grant execute on function public.creer_code_grande_famille(uuid, text, text),
  public.repondre_grande_famille(uuid, uuid, boolean), public.quitter_grande_famille(uuid),
  public.retirer_de_grande_famille(uuid, uuid), public.renommer_groupe(uuid, text),
  public.partager_enfant(uuid, text, boolean), public.mes_groupes(), public.mes_defis(),
  public.creer_defi(text, jsonb, uuid), public.clore_defi(text, jsonb), public.supprimer_defi(text)
  to authenticated;
