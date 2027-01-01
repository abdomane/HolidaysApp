-- Donne à un compte le droit de régler les décors pour toutes les tablettes (page « admin/ » de l'application).
-- À coller dans le tableau de bord Supabase (« SQL Editor »), projet de test ou de production. Le compte doit exister :
-- un compte à part, sans famille, est conseillé (docs/DECORS.md, « Un compte à part pour la page »). Enregistre ses deux
-- appareils sur la page aussitôt après : avant, le mot de passe seul suffit pour en enregistrer un.
-- Remplace l'adresse ci-dessous dans l'éditeur seulement : aucune adresse réelle ne va dans le dépôt.
do $$
declare
  adresse constant text := 'REMPLACE_PAR_TON_ADRESSE';
  compte uuid;
begin
  select u.id into compte from auth.users u
  where lower(u.email) = lower(adresse) and u.email_confirmed_at is not null;
  if compte is null then
    raise exception 'aucun compte confirmé avec cette adresse';
  end if;
  insert into private.administrateurs (compte_id) values (compte) on conflict do nothing;
end
$$;

-- Contrôle : une ligne par administrateur. Pour retirer ce droit : delete from private.administrateurs where compte_id = '…';
select compte_id, ajoute_le from private.administrateurs order by ajoute_le;
