-- Les erreurs techniques de l'application (docs/securite/conception-erreurs.md). Des compteurs, jamais un rapport par
-- appareil : ni famille, ni appareil, ni session, ni adresse IP, ni heure. Aucune colonne n'accepte un texte libre : même
-- quelqu'un qui appelle la fonction à la main ne peut rien y écrire d'autre. Gardés 30 jours.

create extension if not exists pg_cron with schema pg_catalog;

-- Les deux listes sont celles de src/core/erreurs.js (tests/unit/erreurs.spec.js les compare).
create table private.erreurs (
  -- le jour où la base a reçu le rapport
  jour date not null default (now() at time zone 'utc')::date,
  version text not null check (version ~ '^[0-9a-f]{7}$'),
  ecran text not null check (ecran in ('demarrage', 'missions', 'habitudes', 'sourate', 'jardin', 'resultats', 'defis',
    'parent', 'telephone')),
  type text not null check (type in ('Error', 'TypeError', 'ReferenceError', 'RangeError', 'SyntaxError', 'URIError',
    'AggregateError', 'AbortError', 'DataCloneError', 'InvalidAccessError', 'InvalidCharacterError',
    'InvalidStateError', 'NetworkError', 'NotAllowedError', 'NotFoundError', 'NotSupportedError', 'QuotaExceededError',
    'SecurityError', 'TimeoutError', 'UnknownError', 'autre')),
  -- ligne et colonne dans le fichier publié de cette version
  endroit text not null check (endroit ~ '^([0-9]{1,5}:[0-9]{1,7}|inconnu)$'),
  -- un appareil ne signale la même erreur qu'une fois par jour
  nombre integer not null default 1,
  primary key (jour, version, ecran, type, endroit)
);
alter table private.erreurs enable row level security;
revoke all on private.erreurs from public, anon, authenticated, service_role;

create function private.rapports_du_jour(p_jour date) returns bigint
language sql stable security definer set search_path = '' as $$
  select coalesce(sum(e.nombre), 0) from private.erreurs e where e.jour = p_jour
$$;

-- Ouverte à tous. 2000 rapports par jour au plus, donc 2000 lignes au plus : au-delà, la base n'écrit plus rien. La
-- réponse est toujours vide : un refus ne se distingue pas d'un rapport gardé.
create function public.signaler_erreur(p_version text, p_ecran text, p_type text, p_endroit text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  -- un seul rapport à la fois, sans file d'attente : sous une avalanche, les autres sont perdus et le plafond tient
  if not pg_try_advisory_xact_lock(hashtext('signaler_erreur')) then return; end if;
  if private.rapports_du_jour((now() at time zone 'utc')::date) >= 2000 then return; end if;
  insert into private.erreurs as e (version, ecran, type, endroit) values (p_version, p_ecran, p_type, p_endroit)
  on conflict (jour, version, ecran, type, endroit) do update set nombre = e.nombre + 1;
exception when check_violation or not_null_violation then
  return;
end
$$;

-- La même erreur, tous écrans et tous jours réunis.
create function private.erreurs_groupees()
returns table (version text, type text, endroit text, ecrans text[], nombre bigint, premier date, dernier date)
language sql stable security definer set search_path = '' as $$
  select e.version, e.type, e.endroit, array_agg(distinct e.ecran), sum(e.nombre), min(e.jour), max(e.jour)
  from private.erreurs e group by 1, 2, 3
$$;

-- Faux si des rapports trop vieux sont encore là : le ménage de la nuit ne passe plus, et les 30 jours promis non plus.
create function private.menage_erreurs_fait() returns boolean
language sql stable security definer set search_path = '' as $$
  select not exists (select 1 from private.erreurs e where e.jour < (now() at time zone 'utc')::date - 32)
$$;

-- Ce que lit le veilleur GitHub, sans compte : un seul mot. « alerte » le lendemain de l'arrivée d'une erreur jamais vue
-- dans cette version, et ce jour-là seulement.
create function public.etat_erreurs() returns text
language sql stable security definer set search_path = '' as $$
  select case when private.menage_erreurs_fait() and not exists (
    select 1 from private.erreurs_groupees() g where g.premier = (now() at time zone 'utc')::date - 1
  ) then 'ok' else 'alerte' end
$$;

-- Ce que lit l'administrateur.
create function public.suivi_erreurs() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.est_administrateur() then
    raise exception 'réservé à l''administrateur' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'plein', exists (
      select 1 from (select distinct e.jour from private.erreurs e) j where private.rapports_du_jour(j.jour) >= 2000),
    'menage', private.menage_erreurs_fait(),
    'erreurs', coalesce((
      select jsonb_agg(to_jsonb(x) order by x.nombre desc, x.dernier desc, x.version, x.endroit) from (
        select * from private.erreurs_groupees() g order by g.nombre desc, g.dernier desc limit 100) x), '[]'));
end
$$;

revoke all on function private.rapports_du_jour(date), private.erreurs_groupees(), private.menage_erreurs_fait()
  from public, anon, authenticated, service_role;
revoke all on function public.signaler_erreur(text, text, text, text), public.etat_erreurs(), public.suivi_erreurs()
  from public, anon;
grant execute on function public.signaler_erreur(text, text, text, text), public.etat_erreurs() to anon, authenticated;
grant execute on function public.suivi_erreurs() to authenticated;

-- Le ménage a sa propre tâche : private.regler_effacement() (migration 16) ne l'arrête pas. 3 h 37, heure universelle.
select cron.schedule('menage-erreurs', '37 3 * * *',
  $$delete from private.erreurs where jour <= (now() at time zone 'utc')::date - 30$$);
