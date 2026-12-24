-- Les plans de vacances, modifiables sur la tablette et sur le téléphone des parents :
-- docs/securite/conception-plans-telephone.md, sections 4 à 6. Une ligne par plan dans public.reglages, genre « plan » ;
-- local_id est l'identifiant du plan. Les journées, les récitations, les étoiles et les pièces n'y sont jamais.

-- Un jour écrit « AAAA-MM-JJ » et qui existe au calendrier, sinon rien.
create function private.jour_du_texte(t text) returns date
language sql immutable set search_path = '' as $$
  select case
    when t ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' then case when pg_input_is_valid(t, 'date') then t::date end
  end
$$;

create function private.jour_de(v jsonb) returns date
language sql immutable set search_path = '' as $$
  select case when jsonb_typeof(v) = 'string' then private.jour_du_texte(v #>> '{}') end
$$;

create function private.texte_court(v jsonb) returns boolean
language sql immutable set search_path = '' as $$
  select coalesce(jsonb_typeof(v) = 'string' and char_length(v #>> '{}') <= 40, false)
$$;

create function private.entier_entre(v jsonb, mini integer, maxi integer) returns boolean
language sql immutable set search_path = '' as $$
  select case
    when jsonb_typeof(v) = 'number' and v #>> '{}' ~ '^[0-9]{1,4}$' then (v #>> '{}')::integer between mini and maxi
    else false
  end
$$;

-- Un plan en service : ce que l'application sait lire, dans ses bornes, et rien d'autre. Ses dates sont déjà vérifiées.
create function private.plan_complet(p jsonb) returns boolean
language plpgsql immutable set search_path = '' as $$
declare
  champs constant text[] :=
    array['t', 'start', 'end', 'per', 'cdl', 'goal', 'tasks', 'cust', 'pcm', 'types', 'mem', 'rev'];
  tache constant text := '^(h|j|l|e|a|c[a-z0-9]{1,16})$';
  debut constant date := private.jour_de(p -> 'start');
  fin constant date := private.jour_de(p -> 'end');
  cle text;
  val jsonb;
begin
  if p - champs - 'ta'::text <> '{}'::jsonb or not p ?& champs then return false; end if;
  if not private.texte_court(p -> 't') or (p ? 'ta' and not private.texte_court(p -> 'ta')) then return false; end if;
  if not (private.entier_entre(p -> 'per', 1, 6) and private.entier_entre(p -> 'cdl', 0, 6)
    and private.entier_entre(p -> 'goal', 1, 6)) then return false; end if;
  if jsonb_typeof(p -> 'tasks') <> 'array' or jsonb_typeof(p -> 'cust') <> 'object'
    or jsonb_typeof(p -> 'pcm') <> 'object' or jsonb_typeof(p -> 'types') <> 'object'
    or jsonb_typeof(p -> 'mem') <> 'object' or jsonb_typeof(p -> 'rev') <> 'object' then return false; end if;

  -- les tâches libres du plan, y compris celles retirées, gardées pour les remettre
  if (select count(*) from jsonb_object_keys(p -> 'cust')) > 40 then return false; end if;
  for cle, val in select key, value from jsonb_each(p -> 'cust') loop
    if cle !~ '^c[a-z0-9]{1,16}$' or jsonb_typeof(val) <> 'object' then return false; end if;
    if val - array['t', 'ic', 'col', 'note', 'lg', 'k'] <> '{}'::jsonb then return false; end if;
    if not private.texte_court(val -> 't') then return false; end if;
    if coalesce(jsonb_typeof(val -> 'note'), 'boolean') <> 'boolean' then return false; end if;
    if coalesce(val ->> 'ic', '') !~ '^[a-z]{0,12}$' or coalesce(val ->> 'col', '') !~ '^[a-z]{0,12}$'
      or coalesce(val ->> 'k', '') !~ '^[a-z]{0,20}$' or coalesce(val ->> 'lg', '') not in ('', 'en', 'fr', 'ar')
    then return false; end if;
  end loop;

  -- 1 à 10 tâches, toutes différentes ; une tâche libre doit être décrite dans « cust »
  if jsonb_array_length(p -> 'tasks') not between 1 and 10 then return false; end if;
  if exists (
    select 1 from jsonb_array_elements(p -> 'tasks') as t (v)
    where jsonb_typeof(v) <> 'string' or v #>> '{}' !~ tache
      or (v #>> '{}' like 'c%' and not (p -> 'cust') ? (v #>> '{}'))
  ) then return false; end if;
  if (select count(distinct v) from jsonb_array_elements(p -> 'tasks') as t (v)) <> jsonb_array_length(p -> 'tasks')
  then return false; end if;

  -- pièces d'or par tâche
  for cle, val in select key, value from jsonb_each(p -> 'pcm') loop
    if cle !~ tache or not private.entier_entre(val, 0, 10) then return false; end if;
  end loop;

  -- le type des journées du plan, et d'elles seules
  for cle, val in select key, value from jsonb_each(p -> 'types') loop
    if coalesce(private.jour_du_texte(cle) not between debut and fin, true)
      or val not in ('"n"'::jsonb, '"c"'::jsonb, '"d"'::jsonb, '"r"'::jsonb)
    then return false; end if;
  end loop;

  -- la sourate à mémoriser : 60 versets au plus
  val := p -> 'mem';
  if val - array['n', 'a', 'b'] <> '{}'::jsonb or not (private.entier_entre(val -> 'n', 1, 114)
    and private.entier_entre(val -> 'a', 1, 286) and private.entier_entre(val -> 'b', 1, 286)) then return false; end if;
  if (val ->> 'b')::integer - (val ->> 'a')::integer not between 0 and 59 then return false; end if;

  -- les sourates à réviser
  val := p -> 'rev';
  if val - array['t', 'auto', 'j', 'l'] <> '{}'::jsonb or not private.texte_court(val -> 't')
    or coalesce(jsonb_typeof(val -> 'auto'), '') <> 'boolean' or coalesce(jsonb_typeof(val -> 'j'), '') <> 'array'
    or coalesce(jsonb_typeof(val -> 'l'), '') <> 'array' then return false; end if;
  if jsonb_array_length(val -> 'j') > 3 or jsonb_array_length(val -> 'l') > 114 then return false; end if;
  if exists (select 1 from jsonb_array_elements(val -> 'j') as t (v) where not private.entier_entre(v, 28, 30))
    or exists (select 1 from jsonb_array_elements(val -> 'l') as t (v) where not private.entier_entre(v, 1, 114))
  then return false; end if;
  return true;
end
$$;

-- Retiré, un plan ne garde que ses dates : les noms et les sourates n'y restent pas.
create function private.plan_valide(p jsonb, p_actif boolean) returns boolean
language plpgsql immutable set search_path = '' as $$
begin
  if jsonb_typeof(p) <> 'object' or octet_length(p::text) > 16384 then return false; end if;
  if private.jour_de(p -> 'start') is null or private.jour_de(p -> 'end') is null then return false; end if;
  if private.jour_de(p -> 'end') - private.jour_de(p -> 'start') not between 0 and 61 then return false; end if;
  if not p_actif then return p - array['start', 'end'] = '{}'::jsonb; end if;
  return private.plan_complet(p);
end
$$;

revoke all on function
  private.jour_du_texte(text),
  private.jour_de(jsonb),
  private.texte_court(jsonb),
  private.entier_entre(jsonb, integer, integer),
  private.plan_complet(jsonb),
  private.plan_valide(jsonb, boolean)
from public;
grant execute on function
  private.jour_du_texte(text),
  private.jour_de(jsonb),
  private.texte_court(jsonb),
  private.entier_entre(jsonb, integer, integer),
  private.plan_complet(jsonb),
  private.plan_valide(jsonb, boolean)
to authenticated, service_role;

alter table public.reglages
  drop constraint reglages_genre_check,
  add constraint reglages_genre_check
    check (genre in ('recompense', 'habitude', 'bonne_action', 'motif', 'plan')),
  drop constraint reglages_contenu_check,
  add constraint reglages_contenu_check check (
    case when genre = 'plan' then private.plan_valide(contenu, actif) else private.reglage_valide(genre, contenu) end
  );

-- Comme avant (version, date, auteur, limites des listes). Pour les plans, en plus : 12 par enfant, jamais deux plans
-- d'un enfant aux mêmes dates, et un plan terminé qu'un parent ne peut que renommer.
create or replace function private.preparer_reglage() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  limite constant integer := case new.genre when 'recompense' then 30 when 'habitude' then 8 else 12 end;
  appareil constant uuid := private.appareil_courant();
  -- terminé sous tous les fuseaux horaires : l'application, elle, juge avec la date de l'appareil
  hier_partout constant date := ((now() at time zone 'utc') - interval '12 hours')::date;
  nouveau boolean;
begin
  new.modifie_le := now();
  new.modifie_par := (select auth.uid());
  new.modifie_depuis := case when appareil is null then 'parent' else 'tablette' end;
  new.version := case when tg_op = 'INSERT' then 1 else old.version + 1 end;
  nouveau := new.actif and (tg_op = 'INSERT' or not old.actif);
  -- une autre famille sera refusée par les règles d'accès, qui passent après : ne rien lui apprendre des limites
  -- ni des dates prises
  if (select auth.uid()) is not null
    and new.famille_id is distinct from private.famille_du_parent()
    and new.famille_id is distinct from private.famille_de_l_appareil()
  then
    return new;
  end if;

  if new.genre = 'plan' then
    if not new.actif and jsonb_typeof(new.contenu) = 'object' then
      new.contenu := jsonb_strip_nulls(
        jsonb_build_object('start', new.contenu -> 'start', 'end', new.contenu -> 'end'));
    end if;
    -- la tablette, elle, peut envoyer avec retard un réglage fait pendant le plan
    if tg_op = 'UPDATE' and appareil is null and (select auth.uid()) is not null
      and private.jour_de(old.contenu -> 'end') < hier_partout
      and (new.actif <> old.actif or new.contenu - array['t', 'ta'] <> old.contenu - array['t', 'ta'])
    then
      raise exception 'plan terminé' using errcode = '23514';
    end if;
  end if;

  if new.actif and (nouveau or new.genre = 'plan') then
    perform pg_advisory_xact_lock(hashtextextended(
      concat_ws('/', 'reglages', new.famille_id, new.enfant_gid, new.genre), 0));
    if nouveau and (
      select count(*) from public.reglages r
      where r.famille_id = new.famille_id and r.enfant_gid = new.enfant_gid and r.genre = new.genre
        and r.actif and r.local_id <> new.local_id
    ) >= limite then
      raise exception 'liste pleine' using errcode = '23514';
    end if;
    if new.genre = 'plan' and exists (
      select 1 from public.reglages r
      where r.famille_id = new.famille_id and r.enfant_gid = new.enfant_gid and r.genre = 'plan'
        and r.actif and r.local_id <> new.local_id
        and private.jour_de(r.contenu -> 'start') <= private.jour_de(new.contenu -> 'end')
        and private.jour_de(r.contenu -> 'end') >= private.jour_de(new.contenu -> 'start')
    ) then
      raise exception 'plan croisé' using errcode = '23514';
    end if;
  end if;
  return new;
end
$$;
