-- La grande famille : plusieurs familles qui font des défis ensemble (docs/securite/conception-grandes-familles.md).
-- Un parent crée un code et le partage ; chaque demande attend le « oui » du parent qui a créé le code. Avant ce oui,
-- personne ne voit rien, dans un sens ni dans l'autre. Personne ne lit ni n'écrit ces tables en direct.

create table public.grandes_familles (
  id uuid primary key default gen_random_uuid(),
  -- la famille qui l'a créée peut en retirer une autre
  creee_par uuid references public.familles on delete set null,
  creee_le timestamptz not null default now()
);
create index on public.grandes_familles (creee_par);

create table public.codes_grande_famille (
  id uuid primary key default gen_random_uuid(),
  grande_famille_id uuid not null references public.grandes_familles on delete cascade,
  famille_id uuid not null references public.familles on delete cascade,
  -- empreinte SHA-256 du code, jamais le code
  empreinte_code text not null unique check (empreinte_code ~ '^[0-9a-f]{64}$'),
  cree_par uuid not null references auth.users on delete cascade,
  cree_le timestamptz not null default now(),
  expire_le timestamptz not null default now() + interval '7 days',
  demandes integer not null default 0 check (demandes between 0 and 10),
  check (expire_le <= cree_le + interval '7 days')
);
create index on public.codes_grande_famille (grande_famille_id);
create index on public.codes_grande_famille (famille_id);
create index on public.codes_grande_famille (cree_par);

create table public.grande_famille_membres (
  -- une famille n'est que dans une grande famille, ou n'attend que pour une
  famille_id uuid primary key references public.familles on delete cascade,
  grande_famille_id uuid not null references public.grandes_familles on delete cascade,
  -- le nom que les autres familles voient : « Les cousins de Lyon »
  nom text not null check (char_length(btrim(nom)) between 1 and 40),
  demande_par uuid references auth.users on delete set null,
  demande_le timestamptz not null default now(),
  -- vide pour la famille qui a créé la grande famille
  code_id uuid references public.codes_grande_famille on delete set null,
  accepte_le timestamptz
);
create index on public.grande_famille_membres (grande_famille_id);
create index on public.grande_famille_membres (code_id);
create index on public.grande_famille_membres (demande_par);

-- Un enfant vu par les autres tablettes : de sa famille toujours, de la grande famille si « partage » est vrai.
create table public.participants (
  famille_id uuid not null references public.familles on delete cascade,
  enfant_gid text not null check (enfant_gid ~ '^[A-Za-z0-9]{4,40}$'),
  -- prénom, genre, thème et scores par jour
  contenu jsonb not null check (jsonb_typeof(contenu) = 'object' and octet_length(contenu::text) <= 16384),
  partage boolean not null default false,
  maj_le timestamptz not null default now(),
  primary key (famille_id, enfant_gid)
);

revoke all on public.grandes_familles, public.codes_grande_famille, public.grande_famille_membres,
  public.participants from anon, authenticated;
grant all on public.grandes_familles, public.codes_grande_famille, public.grande_famille_membres,
  public.participants to service_role;
alter table public.grandes_familles enable row level security;
alter table public.codes_grande_famille enable row level security;
alter table public.grande_famille_membres enable row level security;
alter table public.participants enable row level security;

-- La grande famille où cette famille est acceptée, si son accord est toujours en cours.
create function private.grande_famille_de(p_famille uuid) returns uuid
language sql stable security definer set search_path = '' as $$
  select m.grande_famille_id
  from public.grande_famille_membres m join public.familles f on f.id = m.famille_id
  where m.famille_id = p_famille and m.accepte_le is not null
    and f.consentement_le is not null and f.retrait_demande_le is null
$$;

-- Sortir : le partage s'arrête tout de suite. Une grande famille sans famille acceptée disparaît.
create function private.sortir_de_grande_famille(p_famille uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  groupe uuid;
begin
  update public.participants p set partage = false where p.famille_id = p_famille;
  delete from public.codes_grande_famille c where c.famille_id = p_famille;
  delete from public.grande_famille_membres m where m.famille_id = p_famille
  returning m.grande_famille_id into groupe;
  delete from public.grandes_familles g where g.id = groupe
    and not exists (
      select 1 from public.grande_famille_membres m where m.grande_famille_id = g.id and m.accepte_le is not null
    );
end
$$;

create function private.sortir_au_retrait() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform private.sortir_de_grande_famille(new.id);
  return null;
end
$$;
create trigger familles_retrait after update of retrait_demande_le on public.familles
  for each row when (old.retrait_demande_le is null and new.retrait_demande_le is not null)
  execute function private.sortir_au_retrait();
revoke all on function private.grande_famille_de(uuid), private.sortir_de_grande_famille(uuid),
  private.sortir_au_retrait() from public;

-- Un code de 16 caractères, à partager avec les autres parents : 7 jours, 10 demandes. Le premier crée la grande
-- famille ; p_nom ne sert qu'à ce moment-là.
create function public.creer_code_grande_famille(p_nom text default null) returns text
language plpgsql security definer set search_path = '' as $$
declare
  alphabet constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  famille uuid := private.famille_en_accord();
  groupe uuid;
  code text := '';
  octet integer;
begin
  if famille is null then
    raise exception 'accord des parents attendu' using errcode = '42501';
  end if;
  -- les deux parents en même temps ne créent pas deux grandes familles
  perform 1 from public.familles f where f.id = famille for update;
  groupe := private.grande_famille_de(famille);
  if groupe is null then
    if exists (select 1 from public.grande_famille_membres m where m.famille_id = famille) then
      raise exception 'demande en attente' using errcode = '23514';
    end if;
    insert into public.grandes_familles (creee_par) values (famille) returning id into groupe;
    insert into public.grande_famille_membres (famille_id, grande_famille_id, nom, demande_par, accepte_le)
    values (famille, groupe, btrim(p_nom), (select auth.uid()), now());
  end if;
  if (
    select count(*) from public.codes_grande_famille c where c.famille_id = famille and c.expire_le > now()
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
create function public.demander_grande_famille(p_code text, p_nom text, p_enfants text[] default '{}')
returns void
language plpgsql security definer set search_path = '' as $$
declare
  famille uuid := private.famille_en_accord();
  le_code record;
begin
  if famille is null then
    raise exception 'accord des parents attendu' using errcode = '42501';
  end if;
  if exists (
    select 1 from public.grande_famille_membres m where m.famille_id = famille and m.accepte_le is not null
  ) then
    raise exception 'déjà membre' using errcode = '23514';
  end if;
  update public.codes_grande_famille c set demandes = c.demandes + 1
  where c.empreinte_code = encode(sha256(convert_to(p_code, 'UTF8')), 'hex')
    and c.expire_le > now() and c.demandes < 10
    and private.grande_famille_de(c.famille_id) = c.grande_famille_id
  returning c.id, c.grande_famille_id into le_code;
  if not found then
    raise exception 'code refusé' using errcode = '22023';
  end if;
  insert into public.grande_famille_membres (famille_id, grande_famille_id, nom, demande_par, code_id)
  values (famille, le_code.grande_famille_id, btrim(p_nom), (select auth.uid()), le_code.id)
  on conflict (famille_id) do update set grande_famille_id = excluded.grande_famille_id, nom = excluded.nom,
    demande_par = excluded.demande_par, demande_le = now(), code_id = excluded.code_id;
  update public.participants p set partage = p.enfant_gid = any (coalesce(p_enfants, '{}'))
  where p.famille_id = famille;
end
$$;

-- Le parent qui a créé le code, et lui seul, dit oui ou non.
create function public.repondre_grande_famille(p_famille uuid, p_oui boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare
  groupe uuid := private.grande_famille_de(private.famille_en_accord());
begin
  -- deux acceptations en même temps ne dépassent pas la limite
  perform 1 from public.grandes_familles g where g.id = groupe for update;
  if not exists (
    select 1 from public.grande_famille_membres m join public.codes_grande_famille c on c.id = m.code_id
    where m.famille_id = p_famille and m.grande_famille_id = groupe and m.accepte_le is null
      and c.cree_par = (select auth.uid())
  ) then
    raise exception 'demande introuvable' using errcode = '42501';
  end if;
  if p_oui is not true then
    perform private.sortir_de_grande_famille(p_famille);
    return;
  end if;
  if (
    select count(*) from public.grande_famille_membres m
    where m.grande_famille_id = groupe and m.accepte_le is not null
  ) >= 10 then
    raise exception 'grande famille pleine' using errcode = '23514';
  end if;
  update public.grande_famille_membres m set accepte_le = now() where m.famille_id = p_famille;
end
$$;

-- Quitter, ou reprendre sa demande.
create function public.quitter_grande_famille() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if private.famille_du_parent() is null then
    raise exception 'réservé à un parent' using errcode = '42501';
  end if;
  perform private.sortir_de_grande_famille(private.famille_du_parent());
end
$$;

create function public.retirer_de_grande_famille(p_famille uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  famille uuid := private.famille_en_accord();
begin
  if p_famille = famille or not exists (
    select 1 from public.grande_famille_membres m join public.grandes_familles g on g.id = m.grande_famille_id
    where m.famille_id = p_famille and g.creee_par = famille and g.id = private.grande_famille_de(famille)
  ) then
    raise exception 'réservé à la famille créatrice' using errcode = '42501';
  end if;
  perform private.sortir_de_grande_famille(p_famille);
end
$$;

-- Montrer ou cacher un enfant aux autres familles.
create function public.partager_enfant(p_gid text, p_oui boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.participants p set partage = p_oui
  where p.famille_id = private.famille_en_accord() and p.enfant_gid = p_gid;
  if not found then
    raise exception 'enfant inconnu' using errcode = '42501';
  end if;
end
$$;

-- Ce que l'écran du parent montre. L'adresse d'un demandeur n'apparaît qu'au créateur du code.
create function public.ma_grande_famille() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  famille uuid := private.famille_en_accord();
  groupe uuid := private.grande_famille_de(famille);
begin
  if famille is null then
    raise exception 'accord des parents attendu' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'etat', case when groupe is not null then 'membre'
      when exists (select 1 from public.grande_famille_membres m where m.famille_id = famille) then 'attente'
      else 'aucune' end,
    'creatrice', exists (
      select 1 from public.grandes_familles g where g.id = groupe and g.creee_par = famille),
    'familles', coalesce((
      select jsonb_agg(jsonb_build_object('id', m.famille_id, 'nom', m.nom, 'moi', m.famille_id = famille)
        order by m.accepte_le)
      from public.grande_famille_membres m
      where m.grande_famille_id = groupe and m.accepte_le is not null), '[]'),
    'demandes', coalesce((
      select jsonb_agg(jsonb_build_object('id', m.famille_id, 'nom', m.nom, 'email', u.email, 'le', m.demande_le)
        order by m.demande_le)
      from public.grande_famille_membres m
        join public.codes_grande_famille c on c.id = m.code_id
        join auth.users u on u.id = m.demande_par
      where m.grande_famille_id = groupe and m.accepte_le is null and c.cree_par = (select auth.uid())), '[]'),
    'enfants', coalesce((
      select jsonb_agg(jsonb_build_object('gid', p.enfant_gid, 'nom', p.contenu -> 'p' ->> 'n',
        'partage', p.partage) order by p.enfant_gid)
      from public.participants p where p.famille_id = famille), '[]'));
end
$$;

revoke all on function public.creer_code_grande_famille(text),
  public.demander_grande_famille(text, text, text[]), public.repondre_grande_famille(uuid, boolean),
  public.quitter_grande_famille(), public.retirer_de_grande_famille(uuid),
  public.partager_enfant(text, boolean), public.ma_grande_famille() from public, anon;
grant execute on function public.creer_code_grande_famille(text),
  public.demander_grande_famille(text, text, text[]), public.repondre_grande_famille(uuid, boolean),
  public.quitter_grande_famille(), public.retirer_de_grande_famille(uuid),
  public.partager_enfant(text, boolean), public.ma_grande_famille() to authenticated;
