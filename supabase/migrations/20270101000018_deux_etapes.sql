-- La page de l'administrateur demande un code en plus du mot de passe (docs/DECORS.md, « Connexion en deux étapes »).
-- La base l'exige elle-même : une session ouverte au mot de passe seul ne lit et n'écrit plus rien de cette page.
--
-- private.est_administrateur() ne change pas : elle dit QUI est administrateur, pas ce qu'il a le droit de faire.
--   supprimer_mon_compte s'en sert pour refuser d'effacer ce compte : avec la condition du code, le téléphone, qui n'en
--   demande pas, pourrait l'effacer. mes_parents et je_suis_administrateur ne disent à un compte que ce qu'il est.
-- « Inviter une nouvelle famille » (migration 13) ne demande pas encore le code : ce geste est sur le téléphone. Il
--   passera sur la page, avec cette règle.

-- Sans les migrations 16 et 17, rien ne change : PostgreSQL créerait leurs fonctions de suivi sans voir ce qui leur manque.
do $$
begin
  if to_regprocedure('public.suivi_effacement()') is null or to_regprocedure('public.suivi_erreurs()') is null then
    raise exception 'installer d''abord les migrations 16 et 17';
  end if;
end
$$;

-- Le compte, et un code vérifié pendant cette session. Un jeton sans niveau vaut « mot de passe seul » ; la réponse
-- n'est jamais null, car « if not null » laisserait passer.
create function private.administrateur_confirme() returns boolean
language sql stable security definer set search_path = '' as $$
  select private.est_administrateur() and coalesce((select auth.jwt()) ->> 'aal', '') = 'aal2'
$$;
revoke all on function private.administrateur_confirme() from public, anon, authenticated, service_role;
grant execute on function private.administrateur_confirme() to authenticated;

alter policy "administrateur : tout" on public.decors
  using ((select private.administrateur_confirme())) with check ((select private.administrateur_confirme()));

-- Comme dans la migration 16 : seule la première condition change.
create or replace function public.suivi_effacement() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.administrateur_confirme() then
    raise exception 'réservé à l''administrateur' using errcode = '42501';
  end if;
  return private.sante_effacement() || jsonb_build_object(
    'attente', coalesce((
      select jsonb_agg(jsonb_build_object('le', x.le, 'familles', x.n) order by x.le) from (
        select ((f.retrait_demande_le + interval '7 days') at time zone 'utc')::date as le, count(*) as n
        from public.familles f where f.retrait_demande_le is not null and private.donnees_en_ligne(f.id) > 0
        group by 1) x), '[]'),
    'journal', coalesce((
      select jsonb_agg(to_jsonb(e) - 'id' order by e.passage_le desc, e.id) from (
        select * from private.effacements j order by j.passage_le desc, j.id limit 60) e), '[]'));
end
$$;

-- Comme dans la migration 17 : seule la première condition change.
create or replace function public.suivi_erreurs() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.administrateur_confirme() then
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
