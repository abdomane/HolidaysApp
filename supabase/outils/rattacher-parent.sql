-- Rattache un compte parent à une nouvelle famille, dont il devient le propriétaire.
-- Projet de test, ou de production (étapes : docs/MISE-EN-PRODUCTION.md). À coller dans le tableau de bord Supabase
-- (« SQL Editor »), après avoir créé le compte dans « Authentication » > « Users » > « Add user », confirmation
-- automatique cochée.
-- Remplace l'adresse ci-dessous dans l'éditeur seulement : aucune adresse réelle ne va dans le dépôt.
do $$
declare
  adresse constant text := 'REMPLACE_PAR_TON_ADRESSE';
  compte uuid;
  famille uuid;
begin
  select u.id into compte from auth.users u
  where lower(u.email) = lower(adresse) and u.email_confirmed_at is not null;
  if compte is null then
    raise exception 'aucun compte confirmé avec cette adresse';
  end if;
  if exists (select 1 from public.parents p where p.compte_id = compte) then
    raise exception 'ce compte est déjà rattaché à une famille';
  end if;
  -- aucun accord ici : le parent le donne lui-même dans l'application, à sa première connexion
  insert into public.familles default values returning id into famille;
  insert into public.parents (famille_id, compte_id, role) values (famille, compte, 'proprietaire');
end
$$;

-- Contrôle : une ligne « proprietaire » datée de maintenant.
select role, ajoute_le from public.parents order by ajoute_le desc limit 3;
