-- Une habitude peut ne rapporter aucune pièce, et le coefficient des malus se règle aussi depuis le téléphone.
-- Le coefficient est une ligne de public.reglages, genre « coef », pour toute la famille : enfant_gid « FAMILLE »,
-- local_id « coef », contenu {"c": 0, 0.5 ou 1}. Mêmes accès que les malus : les parents et les tablettes de la
-- famille. Il ne se supprime pas.

-- Seul changement : le minimum d'une habitude passe de 1 à 0.
create or replace function private.reglage_valide(p_genre text, p_contenu jsonb) returns boolean
language sql immutable set search_path = '' as $$
  select coalesce(
    case
      when jsonb_typeof(p_contenu) <> 'object' then false
      when p_contenu - array['t', 'a', 'k', 'c', 'ic', 'i', 'o'] <> '{}'::jsonb then false
      when exists (
        select 1 from jsonb_each(p_contenu) e
        where jsonb_typeof(e.value) <> case when e.key in ('c', 'o') then 'number' else 'string' end
      ) then false
      when p_contenu ->> 'c' !~ '^[0-9]{1,3}$' then false
      when p_contenu ? 'o' and p_contenu ->> 'o' !~ '^[0-9]{1,4}$' then false
      else
        (p_contenu ->> 'c')::integer
          between (case when p_genre = 'habitude' then 0 else 1 end)
          and (case when p_genre = 'recompense' then 200 else 20 end)
        and char_length(p_contenu ->> 't') <= (case when p_genre = 'motif' then 50 else 60 end)
        and char_length(coalesce(p_contenu ->> 'a', '')) <= (case when p_genre = 'motif' then 50 else 60 end)
        and coalesce(p_contenu ->> 'k', '') ~ '^[a-z]{0,20}$'
        and coalesce(p_contenu ->> 'ic', '') ~ '^[a-z]{0,12}$'
        and char_length(coalesce(p_contenu ->> 'i', '')) <= 8
    end,
    false)
$$;

alter table public.reglages
  drop constraint reglages_genre_check,
  add constraint reglages_genre_check
    check (genre in ('recompense', 'habitude', 'bonne_action', 'motif', 'plan', 'coef')),
  drop constraint reglages_famille_check,
  add constraint reglages_famille_check check ((genre in ('motif', 'coef')) = (enfant_gid = 'FAMILLE')),
  drop constraint reglages_contenu_check,
  add constraint reglages_contenu_check check (
    case genre
      when 'plan' then private.plan_valide(contenu, actif)
      when 'coef' then contenu in ('{"c":0}'::jsonb, '{"c":0.5}'::jsonb, '{"c":1}'::jsonb)
      else private.reglage_valide(genre, contenu)
    end
  ),
  add constraint reglages_coef_check check (genre <> 'coef' or (local_id = 'coef' and actif));
