-- Un parent efface pour toujours les données en ligne d'un enfant : sa copie, les réponses, ses listes. La tablette
-- garde les siennes, mais n'a plus le droit de rien envoyer pour lui, jusqu'à une nouvelle liaison avec un code.

-- Tout réussit ou rien ne change. Recommencer ne fait rien de plus : la réponse a pu se perdre en route.
create function public.effacer_enfant(p_gid text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  famille uuid := private.famille_du_parent();
  tablette uuid;
begin
  if famille is null then
    raise exception 'réservé à un parent' using errcode = '42501';
  end if;
  -- la liaison d'abord : la tablette perd ses droits sur cet enfant
  delete from public.appareil_enfants e where e.famille_id = famille and e.enfant_gid = p_gid
  returning e.appareil_id into tablette;
  delete from public.copies c where c.famille_id = famille and c.enfant_gid = p_gid;
  delete from public.demandes d where d.famille_id = famille and d.enfant_gid = p_gid;
  delete from public.reglages r where r.famille_id = famille and r.enfant_gid = p_gid;
  -- plus aucun enfant en ligne : la liste commune des malus part aussi
  if not exists (select 1 from public.copies c where c.famille_id = famille)
    and not exists (select 1 from public.appareil_enfants e where e.famille_id = famille) then
    delete from public.reglages r where r.famille_id = famille;
  end if;
  -- une tablette qui ne suit plus aucun enfant est retirée
  update public.appareils a set retire_le = now()
  where a.id = tablette and a.retire_le is null
    and not exists (select 1 from public.appareil_enfants e where e.appareil_id = a.id);
end
$$;
revoke all on function public.effacer_enfant(text) from public, anon;
grant execute on function public.effacer_enfant(text) to authenticated;

-- Un téléphone resté ouvert chez l'autre parent ne remet rien en ligne pour un enfant effacé : un parent n'écrit que
-- pour un enfant dont la famille a une copie.
create function private.enfants_suivis() returns setof text
language sql stable security definer set search_path = '' as $$
  select c.enfant_gid from public.copies c where c.famille_id = private.famille_du_parent()
$$;
create function private.listes_suivies() returns setof text
language sql stable security definer set search_path = '' as $$
  select g from private.enfants_suivis() g
  union all
  select 'FAMILLE' where exists (select 1 from private.enfants_suivis())
$$;
revoke all on function private.enfants_suivis(), private.listes_suivies() from public;
grant execute on function private.enfants_suivis(), private.listes_suivies() to authenticated;

alter policy demandes_creer on public.demandes
  with check (
    famille_id = (select private.famille_du_parent())
    and enfant_gid in (select private.enfants_suivis())
  );
alter policy reglages_creer on public.reglages
  with check (
    (
      famille_id = (select private.famille_en_accord())
      and enfant_gid in (select private.listes_suivies())
    )
    or (
      famille_id = (select private.famille_de_l_appareil())
      and enfant_gid in (select private.listes_de_l_appareil())
    )
  );
