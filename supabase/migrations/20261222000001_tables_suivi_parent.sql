-- Suivi parent : les 7 tables validées le 2026-12-22 (docs/securite/conception-supabase.md).
-- Les règles d'accès sont dans la migration suivante. Les catalogues viendront plus tard (choix T9).

-- Rien de ce qui sera créé ensuite dans « public » n'est ouvert d'office à la clé publique ou à un compte.
alter default privileges for role postgres in schema public revoke all on tables from anon, authenticated;
alter default privileges for role postgres in schema public revoke all on functions from anon, authenticated;

create table public.familles (
  id uuid primary key default gen_random_uuid(),
  consentement_version text not null check (char_length(consentement_version) between 1 and 20),
  consentement_le timestamptz not null,
  consentement_par uuid not null,
  creee_le timestamptz not null default now()
);

create table public.parents (
  famille_id uuid not null references public.familles on delete cascade,
  compte_id uuid not null references auth.users on delete cascade,
  role text not null check (role in ('proprietaire', 'parent')),
  ajoute_le timestamptz not null default now(),
  primary key (famille_id, compte_id),
  -- un compte n'est que dans une famille (choix T6)
  unique (compte_id)
);

create table public.appareils (
  id uuid primary key default gen_random_uuid(),
  famille_id uuid not null references public.familles on delete cascade,
  compte_id uuid not null unique references auth.users on delete cascade,
  nom text check (char_length(nom) <= 40),
  relie_le timestamptz not null default now(),
  relie_par uuid not null,
  vu_le timestamptz,
  retire_le timestamptz,
  unique (id, famille_id)
);
create index on public.appareils (famille_id);

-- Les lignes d'une tablette retirée sont effacées : un enfant n'a donc qu'une tablette active dans sa famille.
create table public.appareil_enfants (
  appareil_id uuid not null,
  famille_id uuid not null,
  enfant_gid text not null check (enfant_gid ~ '^[A-Za-z0-9]{4,40}$'),
  primary key (appareil_id, enfant_gid),
  unique (famille_id, enfant_gid),
  foreign key (appareil_id, famille_id) references public.appareils (id, famille_id) on delete cascade
);

create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  famille_id uuid not null references public.familles on delete cascade,
  -- empreinte SHA-256 du code, jamais le code
  empreinte_code text not null unique check (empreinte_code ~ '^[0-9a-f]{64}$'),
  cree_par uuid not null,
  cree_le timestamptz not null default now(),
  expire_le timestamptz not null default now() + interval '10 minutes',
  utilisee_le timestamptz,
  check (expire_le <= cree_le + interval '10 minutes')
);
create index on public.invitations (famille_id);

create table public.copies (
  famille_id uuid not null references public.familles on delete cascade,
  enfant_gid text not null check (enfant_gid ~ '^[A-Za-z0-9]{4,40}$'),
  contenu jsonb not null check (jsonb_typeof(contenu) = 'object' and octet_length(contenu::text) <= 1048576),
  version_format integer not null check (version_format between 1 and 100),
  -- sans lien vers « appareils » : effacer une vieille tablette ne doit pas effacer la copie de l'enfant
  appareil_id uuid not null,
  maj_le timestamptz not null default now(),
  primary key (famille_id, enfant_gid)
);

create table public.demandes (
  -- identifiant créé par le téléphone : la même demande envoyée deux fois n'est gardée qu'une fois
  id uuid primary key,
  famille_id uuid not null references public.familles on delete cascade,
  enfant_gid text not null check (enfant_gid ~ '^[A-Za-z0-9]{4,40}$'),
  type text not null check (type in ('habitude', 'action', 'conversion')),
  decision text not null check (decision in ('accepter', 'refuser')),
  cible_id text not null check (char_length(cible_id) between 1 and 40),
  pieces integer check (pieces between 1 and 20),
  cree_par uuid not null,
  cree_le timestamptz not null default now(),
  expire_le timestamptz not null default now() + interval '7 days',
  statut text not null default 'en_attente' check (statut in ('en_attente', 'appliquee', 'impossible', 'annulee')),
  traitee_le timestamptz,
  check (pieces is null or (type = 'action' and decision = 'accepter'))
);
create unique index demandes_une_en_attente on public.demandes (famille_id, enfant_gid, type, cible_id)
  where statut = 'en_attente';
