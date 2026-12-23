-- Les décors de période (Ramadan, Aïd, été…), réglés par l'administrateur de l'application sans publier de version.
-- Contenu public et sans donnée personnelle : toutes les tablettes le lisent, même non reliées.

-- Qui administre l'application. Hors de l'API : une ligne ne s'ajoute que depuis le tableau de bord (voir supabase/outils).
create table private.administrateurs (
  compte_id uuid primary key references auth.users (id) on delete cascade,
  ajoute_le timestamptz not null default now()
);
alter table private.administrateurs enable row level security;
revoke all on private.administrateurs from public, anon, authenticated;

create function private.est_administrateur() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from private.administrateurs a where a.compte_id = (select auth.uid()))
$$;
revoke all on function private.est_administrateur() from public;
grant execute on function private.est_administrateur() to authenticated;

create table public.decors (
  id text primary key check (id ~ '^[a-z][a-z0-9]{1,19}$' and id not in ('auto', 'non')),
  nom_fr text not null check (length(trim(nom_fr)) between 1 and 30),
  nom_ar text not null check (length(trim(nom_ar)) between 1 and 30),
  phrase_fr text not null check (length(trim(phrase_fr)) between 1 and 60),
  phrase_ar text not null check (length(trim(phrase_ar)) between 1 and 60),
  debut date not null,
  fin date not null,
  chaque_annee boolean not null default false,
  couleur_haut text not null check (couleur_haut ~ '^#[0-9a-fA-F]{6}$'),
  couleur_bas text not null check (couleur_bas ~ '^#[0-9a-fA-F]{6}$'),
  dessins text[] not null check (cardinality(dessins) = 3 and array_position(dessins, null) is null),
  -- l'image réduite par la page d'administration, dans la ligne même : ni fichier ni autre adresse à protéger
  photo text check (length(photo) <= 90000 and photo ~ '^data:image/(webp|jpeg);base64,[A-Za-z0-9+/]+={0,2}$'),
  actif boolean not null default true,
  modifie_le timestamptz not null default now(),
  check (fin >= debut and fin - debut <= 120)
);
alter table public.decors enable row level security;
revoke all on public.decors from public, anon, authenticated;
grant select, insert, update, delete on public.decors to authenticated;
create policy "administrateur : tout" on public.decors for all to authenticated
  using ((select private.est_administrateur())) with check ((select private.est_administrateur()));

create function private.dater_decor() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.modifie_le := clock_timestamp();
  return new;
end
$$;
revoke all on function private.dater_decor() from public;
create trigger dater_decor before insert or update on public.decors
  for each row execute function private.dater_decor();

-- La seule lecture ouverte à tous. La tablette donne l'empreinte de ce qu'elle a déjà : si rien n'a changé, la réponse
-- est minuscule et les photos ne repartent pas. À dates communes, le décor le plus court passe devant (un Aïd en été).
create function public.decors_publies(p_connu text default '') returns jsonb
language sql stable security definer set search_path = '' as $$
  with marque as (
    select md5(coalesce(string_agg(d.id || d.modifie_le::text, ',' order by d.id), '')) as empreinte
    from public.decors d
  )
  select case when m.empreinte = p_connu then jsonb_build_object('empreinte', m.empreinte)
    else jsonb_build_object('empreinte', m.empreinte, 'decors', coalesce((
      select jsonb_agg(to_jsonb(c) - 'modifie_le')
      from (select * from public.decors order by fin - debut, id limit 20) c
    ), '[]'::jsonb)) end
  from marque m
$$;
revoke all on function public.decors_publies(text) from public;
grant execute on function public.decors_publies(text) to anon, authenticated;

create function public.je_suis_administrateur() returns boolean
language sql stable security invoker set search_path = '' as $$
  select private.est_administrateur()
$$;
revoke all on function public.je_suis_administrateur() from public, anon;
grant execute on function public.je_suis_administrateur() to authenticated;
