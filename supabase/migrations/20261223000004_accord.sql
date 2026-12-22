-- L'accord des parents et son retrait. Un seul accord par famille suffit, donné par l'un ou l'autre des parents
-- (décision du 2026-12-22). Sans accord, aucun code n'est créé : aucune tablette n'est reliée, rien n'est envoyé.

-- Une famille peut maintenant exister avant son accord : les trois colonnes sont vides, ou remplies ensemble.
alter table public.familles
  alter column consentement_version drop not null,
  alter column consentement_le drop not null,
  alter column consentement_par drop not null,
  add column retrait_demande_le timestamptz,
  add constraint familles_accord_entier
    check (num_nulls(consentement_version, consentement_le, consentement_par) in (0, 3)),
  add constraint familles_retrait_apres_accord
    check (retrait_demande_le is null or consentement_le is not null);

-- L'accord ne s'écrit plus en direct : seulement par les deux opérations ci-dessous.
revoke update (consentement_version) on public.familles from authenticated;
drop policy familles_modifier on public.familles;
drop trigger familles_consentement on public.familles;
drop function private.dater_consentement();

-- Le premier accord garde sa date et son auteur ; une nouvelle version du texte ou un retrait en demande un autre.
create function public.donner_accord(p_version text) returns void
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
  where f.id = famille
    and (f.consentement_version is distinct from p_version or f.retrait_demande_le is not null);
end
$$;
revoke all on function public.donner_accord(text) from public, anon;
grant execute on function public.donner_accord(text) to authenticated;

-- L'envoi s'arrête tout de suite : tablettes retirées, codes en cours effacés. Les copies en ligne sont ensuite
-- effacées à la main (supabase/outils/effacer-apres-retrait.sql).
create function public.demander_retrait() returns void
language plpgsql security definer set search_path = '' as $$
declare
  famille uuid := private.famille_du_parent();
begin
  update public.familles f set retrait_demande_le = coalesce(f.retrait_demande_le, now())
  where f.id = famille and f.consentement_le is not null;
  if not found then
    raise exception 'aucun accord à retirer' using errcode = '42501';
  end if;
  update public.appareils a set retire_le = now() where a.famille_id = famille and a.retire_le is null;
  delete from public.invitations i where i.famille_id = famille;
end
$$;
revoke all on function public.demander_retrait() from public, anon;
grant execute on function public.demander_retrait() to authenticated;

-- Comme avant (migration 000003), avec l'accord en plus.
create or replace function public.creer_code() returns text
language plpgsql security definer set search_path = '' as $$
declare
  alphabet constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  famille uuid := private.famille_du_parent();
  code text := '';
  octet integer;
begin
  if famille is null then
    raise exception 'réservé à un parent' using errcode = '42501';
  end if;
  if not exists (
    select 1 from public.familles f
    where f.id = famille and f.consentement_le is not null and f.retrait_demande_le is null
  ) then
    raise exception 'accord des parents attendu' using errcode = '42501';
  end if;
  while length(code) < 12 loop
    octet := get_byte(extensions.gen_random_bytes(1), 0);
    -- au-delà de 248 (8 × 31), certains caractères seraient plus probables : on retire un autre octet
    if octet < 248 then
      code := code || substr(alphabet, octet % 31 + 1, 1);
    end if;
  end loop;
  delete from public.invitations i where i.cree_le < now() - interval '1 day';
  insert into public.invitations (famille_id, empreinte_code, cree_par)
  values (famille, encode(sha256(convert_to(code, 'UTF8')), 'hex'), (select auth.uid()));
  return code;
end
$$;
