-- Supprimer son compte et retirer un parent (docs/securite/conception-invitations.md, section 9).
--   Le propriétaire supprime son compte : sa famille et toutes ses données en ligne partent avec lui.
--   Un autre parent supprime le sien : il quitte la famille, rien d'autre n'est effacé.
--   Le propriétaire retire un autre parent : son accès cesse à la demande suivante, son compte reste, sans famille.

-- Un parent s'en va, de quelque façon que ce soit : ses codes ne servent plus. Une famille qui attendait sa réponse
-- pour entrer dans la grande famille n'attend plus : lui seul pouvait répondre.
create function private.oublier_codes_du_parent() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  en_attente uuid;
begin
  for en_attente in
    select m.famille_id
    from public.grande_famille_membres m join public.codes_grande_famille c on c.id = m.code_id
    where c.cree_par = old.compte_id and m.accepte_le is null
  loop
    perform private.sortir_de_grande_famille(en_attente);
  end loop;
  delete from public.codes_grande_famille c where c.cree_par = old.compte_id;
  delete from public.invitations i where i.cree_par = old.compte_id and i.utilisee_le is null;
  delete from public.invitations_parents i where i.cree_par = old.compte_id and i.confirmee_le is null;
  return null;
end
$$;
create trigger parents_depart after delete on public.parents
  for each row execute function private.oublier_codes_du_parent();

-- Ce que l'écran du compte montre. Seul le propriétaire voit l'adresse des autres parents.
create function public.mes_parents() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  moi uuid := (select auth.uid());
  famille uuid := private.famille_du_parent();
begin
  if famille is null then
    raise exception 'réservé à un parent' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'proprietaire', private.est_proprietaire(),
    'administrateur', private.est_administrateur(),
    'autres', (select count(*) from public.parents p where p.famille_id = famille and p.compte_id <> moi),
    'parents', case when private.est_proprietaire() then coalesce((
      select jsonb_agg(jsonb_build_object('id', p.compte_id, 'email', u.email, 'le', p.ajoute_le)
        order by p.ajoute_le, u.email)
      from public.parents p join auth.users u on u.id = p.compte_id
      where p.famille_id = famille and p.compte_id <> moi and p.role = 'parent'), '[]') else '[]' end);
end
$$;

create function public.retirer_parent(p_compte uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.est_proprietaire() then
    raise exception 'réservé au propriétaire' using errcode = '42501';
  end if;
  delete from public.parents p
  where p.compte_id = p_compte and p.famille_id = private.famille_du_parent() and p.role = 'parent';
  if not found then
    raise exception 'parent introuvable' using errcode = '22023';
  end if;
end
$$;

-- Tout réussit ou rien ne change. L'administrateur est refusé : sans lui, plus personne n'invite de famille.
create function public.supprimer_mon_compte() returns void
language plpgsql security definer set search_path = '' as $$
declare
  moi uuid := (select auth.uid());
  famille uuid := private.famille_du_parent();
  tablettes uuid[];
begin
  if famille is null then
    raise exception 'réservé à un parent' using errcode = '42501';
  end if;
  if private.est_administrateur() then
    raise exception 'administrateur' using errcode = '23514';
  end if;
  -- aucune tablette ni aucun parent ne s'ajoute pendant la suppression
  perform 1 from public.familles f where f.id = famille for update;
  if private.est_proprietaire() and not exists (
    select 1 from public.parents p
    where p.famille_id = famille and p.role = 'proprietaire' and p.compte_id <> moi
  ) then
    perform private.sortir_de_grande_famille(famille);
    select coalesce(array_agg(a.compte_id), '{}') into tablettes from public.appareils a where a.famille_id = famille;
    delete from public.familles f where f.id = famille;
    -- les comptes techniques des tablettes
    delete from auth.users u where u.id = any (tablettes);
  end if;
  delete from auth.users u where u.id = moi;
end
$$;

revoke all on function private.oublier_codes_du_parent() from public;
revoke all on function public.mes_parents(), public.retirer_parent(uuid), public.supprimer_mon_compte()
  from public, anon;
grant execute on function public.mes_parents(), public.retirer_parent(uuid), public.supprimer_mon_compte()
  to authenticated;
