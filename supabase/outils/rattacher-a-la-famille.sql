-- Rattache un compte parent à une famille EXISTANTE : l'autre parent, ou un compte recréé après un mot de passe oublié.
-- (rattacher-parent.sql, lui, crée toujours une nouvelle famille.)
-- Projet de test, ou de production (étapes : docs/MISE-EN-PRODUCTION.md). À coller dans le tableau de bord Supabase
-- (« SQL Editor »), après avoir créé le compte dans « Authentication » > « Users » > « Add user », confirmation
-- automatique cochée.
-- Remplace les trois valeurs ci-dessous dans l'éditeur seulement : aucune adresse réelle ne va dans le dépôt.
--
--   adresse        : le compte à rattacher.
--   role_voulu     : 'parent' pour l'autre parent (tout sauf gérer les parents et supprimer la famille) ;
--             'proprietaire' pour le nouveau compte de la personne qui gérait la famille.
--   famille_voulue : identifiant de la famille. Laisser vide s'il n'y en a qu'une (le cas de la phase familiale).
--             Avec plusieurs familles : `select id, creee_le from public.familles;` puis le coller ici.
--
-- Mot de passe oublié par le propriétaire, dans CET ordre (la base refuse de supprimer le seul propriétaire) :
--   1. créer un nouveau compte avec une AUTRE adresse ;
--   2. lancer ce script pour ce compte, avec role_voulu = 'proprietaire' ;
--   3. seulement ensuite, supprimer l'ancien compte dans « Users ». La famille, ses copies et ses tablettes restent.
-- Mot de passe oublié par l'autre parent : supprimer son compte, le recréer, puis lancer ce script avec 'parent'.
-- L'accord déjà donné reste valable : il est rattaché à la famille, pas au compte.
do $$
declare
  adresse constant text := 'REMPLACE_PAR_TON_ADRESSE';
  role_voulu constant text := 'parent';
  famille_voulue constant text := '';
  compte uuid;
  famille uuid;
begin
  if role_voulu not in ('parent', 'proprietaire') then
    raise exception 'role : « parent » ou « proprietaire »';
  end if;

  select u.id into compte from auth.users u
  where lower(u.email) = lower(adresse) and u.email_confirmed_at is not null;
  if compte is null then
    raise exception 'aucun compte confirmé avec cette adresse';
  end if;
  if exists (select 1 from public.parents p where p.compte_id = compte) then
    raise exception 'ce compte est déjà rattaché à une famille';
  end if;

  if famille_voulue <> '' then
    begin
      famille := famille_voulue::uuid;
    exception when invalid_text_representation then
      raise exception 'famille : ce n''est pas un identifiant';
    end;
    if not exists (select 1 from public.familles f where f.id = famille) then
      raise exception 'aucune famille avec cet identifiant';
    end if;
  else
    if (select count(*) from public.familles) <> 1 then
      raise exception 'il y a % familles : donne l''identifiant de celle voulue', (select count(*) from public.familles);
    end if;
    select f.id into famille from public.familles f;
  end if;

  insert into public.parents (famille_id, compte_id, role) values (famille, compte, role_voulu);
end
$$;

-- Contrôle : une ligne datée de maintenant, et au moins un propriétaire dans la famille.
select role, ajoute_le from public.parents order by ajoute_le desc limit 3;
select count(*) filter (where role = 'proprietaire') as proprietaires, count(*) as parents from public.parents;
