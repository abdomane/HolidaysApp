-- L'accord le plus récent reste celui de la famille, même si un téléphone garde une ancienne version de l'application.
-- À installer avant l'application qui envoie « p_voulu ».

-- Deux versions écrites « AAAA-MM-x » se comparent comme des textes. Une autre écriture n'est jamais plus récente.
create function private.accord_plus_recent(p_version text, p_autre text) returns boolean
language sql immutable set search_path = '' as $$
  select coalesce(
    p_version ~ '^[0-9]{4}-[0-9]{2}-[a-z]$' and p_autre ~ '^[0-9]{4}-[0-9]{2}-[a-z]$'
      and p_version collate "C" > p_autre collate "C", false)
$$;
revoke all on function private.accord_plus_recent(text, text) from public;

-- Comme à la migration 4, sauf qu'un texte plus ancien ne change rien. Après un retrait, l'accord d'avant ne vaut plus :
-- la famille donne celui qu'elle a lu, quel qu'il soit.
create or replace function public.donner_accord(p_version text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  famille uuid := private.famille_du_parent();
begin
  if famille is null then
    raise exception 'réservé à un parent' using errcode = '42501';
  end if;
  update public.familles f
  set consentement_version = p_version, consentement_le = now(), consentement_par = (select auth.uid()),
    retrait_demande_le = null
  where f.id = famille and (
    f.retrait_demande_le is not null
    or (f.consentement_version is distinct from p_version
      and not private.accord_plus_recent(f.consentement_version, p_version)));
end
$$;

-- Comme à la migration 4. p_voulu : l'application sait comparer deux accords, et le parent demande bien le retrait. Les
-- versions d'avant « 2027-01-e » ne l'envoient pas : elles retirent encore l'accord qu'elles connaissent, pas un plus
-- récent qu'elles ne savent pas montrer.
drop function public.demander_retrait();
create function public.demander_retrait(p_voulu boolean default false) returns void
language plpgsql security definer set search_path = '' as $$
declare
  famille uuid := private.famille_du_parent();
  donne record;
begin
  select f.consentement_version as version, f.retrait_demande_le into donne
  from public.familles f where f.id = famille and f.consentement_le is not null
  for no key update;
  if not found then
    raise exception 'aucun accord à retirer' using errcode = '42501';
  end if;
  if p_voulu is not true and donne.retrait_demande_le is null
    and private.accord_plus_recent(donne.version, '2027-01-d') then
    raise exception 'application à mettre à jour' using errcode = '23514';
  end if;
  update public.familles f set retrait_demande_le = coalesce(f.retrait_demande_le, now()) where f.id = famille;
  update public.appareils a set retire_le = now() where a.famille_id = famille and a.retire_le is null;
  delete from public.invitations i where i.famille_id = famille;
end
$$;
revoke all on function public.demander_retrait(boolean) from public, anon;
grant execute on function public.demander_retrait(boolean) to authenticated;
