-- Relier une tablette : les deux opérations que la base fait elle-même, chacune d'un seul bloc.

-- Un parent demande un code. 12 caractères pris dans un alphabet sans 0, O, 1, I ni L (on le recopie à la main) ;
-- la base n'en garde que l'empreinte. Les codes de plus d'un jour sont effacés au passage.
create function public.creer_code() returns text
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
revoke all on function public.creer_code() from public, anon;
grant execute on function public.creer_code() to authenticated;

-- La fonction du serveur, après avoir consommé le code et créé le compte, rattache la tablette. La famille et le
-- parent viennent de l'invitation, jamais de la demande. Tout réussit ou rien ne change.
create function public.relier_appareil(p_empreinte text, p_compte uuid, p_nom text, p_enfants text[])
returns uuid
language plpgsql security invoker set search_path = '' as $$
declare
  invitation record;
  appareil uuid;
begin
  select i.famille_id, i.cree_par into invitation
  from public.invitations i
  where i.empreinte_code = p_empreinte and i.utilisee_le is not null;
  if not found or coalesce(cardinality(p_enfants), 0) not between 1 and 8 then
    raise exception 'liaison refusée' using errcode = '22023';
  end if;
  insert into public.appareils (famille_id, compte_id, nom, relie_par)
  values (invitation.famille_id, p_compte, p_nom, invitation.cree_par)
  returning id into appareil;
  -- un enfant n'a qu'une tablette active : la précédente le perd
  delete from public.appareil_enfants e
  where e.famille_id = invitation.famille_id and e.enfant_gid = any (p_enfants);
  insert into public.appareil_enfants (appareil_id, famille_id, enfant_gid)
  select appareil, invitation.famille_id, gid from unnest(p_enfants) gid;
  return appareil;
end
$$;
revoke all on function public.relier_appareil(text, uuid, text, text[]) from public, anon, authenticated;
grant execute on function public.relier_appareil(text, uuid, text, text[]) to service_role;
