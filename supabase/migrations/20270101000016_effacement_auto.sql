-- L'effacement quotidien des données en ligne (docs/securite/conception-effacement.md). Une fois par jour, la base
-- efface : les données d'une famille 7 jours après son retrait d'accord, les réponses traitées ou périmées depuis
-- 30 jours, les comptes jamais confirmés après 7 jours, les codes périmés. Installée, la tâche COMPTE SANS EFFACER (mode
-- « blanc ») ; le propriétaire l'active, ou l'arrête, avec private.regler_effacement().

create extension if not exists pg_cron with schema pg_catalog;

-- Une ligne par type et par passage. Jamais un prénom, un e-mail ni un identifiant : des nombres seulement.
create table private.effacements (
  id bigint generated always as identity primary key,
  passage_le timestamptz not null,
  -- « passage » : une alerte qui concerne tout le passage
  type text not null check (type in ('familles', 'demandes', 'comptes', 'codes', 'passage')),
  etat text not null check (etat in ('ok', 'erreur', 'bloque')),
  -- vrai : compté, rien d'effacé
  a_blanc boolean not null,
  familles integer not null default 0,
  lignes bigint not null default 0,
  duree_ms integer not null default 0,
  -- le code de l'erreur, la table et la règle en cause ; le message, lui, peut citer une donnée
  erreur text
);
create index on private.effacements (passage_le);
alter table private.effacements enable row level security;
revoke all on private.effacements from public, anon, authenticated, service_role;

-- Le nombre de lignes qu'une famille a en ligne, sans elle-même ni ses parents. C'est LA liste des tables à effacer :
-- elle choisit les familles, compte à blanc, et vérifie après l'effacement qu'il ne reste rien.
create function private.donnees_en_ligne(p_famille uuid) returns bigint
language sql stable security definer set search_path = '' as $$
  select (select count(*) from public.copies t where t.famille_id = p_famille)
    + (select count(*) from public.demandes t where t.famille_id = p_famille)
    + (select count(*) from public.reglages t where t.famille_id = p_famille)
    + (select count(*) from public.participants t where t.famille_id = p_famille)
    + (select count(*) from public.partages t where t.famille_id = p_famille)
    + (select count(*) from public.malus_notes t where t.famille_id = p_famille)
    + (select count(*) from public.defis t where t.famille_id = p_famille)
    + (select count(*) from public.appareils t where t.famille_id = p_famille)
    + (select count(*) from public.appareil_enfants t where t.famille_id = p_famille)
    + (select count(*) from public.invitations t where t.famille_id = p_famille)
    + (select count(*) from public.codes_grande_famille t where t.famille_id = p_famille)
    + (select count(*) from public.grande_famille_membres t where t.famille_id = p_famille)
$$;

-- Déjà effacée, une famille garde sa date de retrait : sans données, elle n'est plus choisie.
create function private.familles_a_effacer() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select f.id from public.familles f
  where f.retrait_demande_le < now() - interval '7 days' and private.donnees_en_ligne(f.id) > 0
$$;

-- Les comptes jamais confirmés, avec leur famille si elle est neuve et vide. Au moindre doute, le compte reste :
-- tablette (reliée, ou à son adresse en « tablettes.invalid »), administrateur, déjà connecté une fois, lien renvoyé
-- depuis moins de 7 jours, famille qui a un accord, des données ou un autre parent.
create function private.comptes_a_effacer() returns table (compte uuid, famille uuid)
language sql stable security definer set search_path = '' as $$
  select u.id, p.famille_id
  from auth.users u left join public.parents p on p.compte_id = u.id
  where u.email is not null and lower(u.email) not like '%@tablettes.invalid'
    and u.email_confirmed_at is null and u.phone_confirmed_at is null and u.last_sign_in_at is null
    and u.created_at < now() - interval '7 days'
    and greatest(u.invited_at, u.confirmation_sent_at, u.recovery_sent_at, u.created_at) < now() - interval '7 days'
    and not exists (select 1 from public.appareils a where a.compte_id = u.id)
    and not exists (select 1 from private.administrateurs a where a.compte_id = u.id)
    and (p.famille_id is null or (
      exists (select 1 from public.familles f where f.id = p.famille_id and f.consentement_le is null)
      and not exists (select 1 from public.parents q where q.famille_id = p.famille_id and q.compte_id <> u.id)
      and private.donnees_en_ligne(p.famille_id) = 0))
$$;

-- Les réponses qu'aucune tablette ne lira plus : traitées, ou jamais reçues à temps (une tablette ne demande que celles
-- encore valables).
create function private.demandes_a_effacer() returns setof public.demandes
language sql stable security definer set search_path = '' as $$
  select * from public.demandes d
  where case when d.statut = 'en_attente' then d.expire_le else d.traitee_le end < now() - interval '30 days'
$$;

-- Un seul type : le compte (p_blanc), ou l'efface. Rend le nombre de familles et de lignes.
create function private.effacer_type(p_type text, p_blanc boolean, out familles integer, out lignes bigint)
language plpgsql security definer set search_path = '' as $$
declare
  cas record;
  tablettes uuid[];
  n bigint;
begin
  familles := 0;
  lignes := 0;

  if p_type = 'familles' then
    if p_blanc then
      select count(*), coalesce(sum(private.donnees_en_ligne(x.id)), 0) into familles, lignes
      from private.familles_a_effacer() as x (id);
      return;
    end if;
    -- la ligne de la famille est prise et relue : un accord redonné à cet instant gagne
    for cas in
      select f.id from public.familles f
      where f.id in (select private.familles_a_effacer()) and f.retrait_demande_le < now() - interval '7 days'
      for update
    loop
      familles := familles + 1;
      lignes := lignes + private.donnees_en_ligne(cas.id);
      select coalesce(array_agg(a.compte_id), '{}') into tablettes from public.appareils a where a.famille_id = cas.id;
      perform private.sortir_de_grande_famille(cas.id);
      delete from public.copies t where t.famille_id = cas.id;
      delete from public.demandes t where t.famille_id = cas.id;
      delete from public.reglages t where t.famille_id = cas.id;
      delete from public.participants t where t.famille_id = cas.id;
      delete from public.malus_notes t where t.famille_id = cas.id;
      delete from public.defis t where t.famille_id = cas.id;
      delete from public.invitations t where t.famille_id = cas.id;
      delete from public.appareils t where t.famille_id = cas.id;
      -- les comptes techniques des tablettes, jamais celui d'un parent ni d'un administrateur
      delete from auth.users u where u.id = any (tablettes)
        and not exists (select 1 from public.parents p where p.compte_id = u.id)
        and not exists (select 1 from private.administrateurs a where a.compte_id = u.id);
      if private.donnees_en_ligne(cas.id) > 0 then
        raise exception 'il reste des données' using errcode = '55000', constraint = 'donnees_restantes';
      end if;
    end loop;

  elsif p_type = 'demandes' then
    if p_blanc then
      -- celles d'une famille à effacer sont déjà comptées avec elle
      select count(*) into lignes from private.demandes_a_effacer() d
      where d.famille_id not in (select private.familles_a_effacer());
      return;
    end if;
    delete from public.demandes d where d.id in (select x.id from private.demandes_a_effacer() x);
    get diagnostics lignes = row_count;

  elsif p_type = 'comptes' then
    if p_blanc then
      select count(c.famille), count(*) into familles, lignes from private.comptes_a_effacer() c;
      return;
    end if;
    -- le compte est pris et relu : une adresse confirmée à cet instant gagne
    for cas in
      select u.id from auth.users u
      where u.id in (select c.compte from private.comptes_a_effacer() c) and u.email_confirmed_at is null
      for update
    loop
      -- la famille d'abord : la base refuse une famille sans propriétaire
      delete from public.familles f
      where f.id in (select c.famille from private.comptes_a_effacer() c where c.compte = cas.id);
      get diagnostics n = row_count;
      familles := familles + n;
      delete from auth.users u where u.id = cas.id;
      lignes := lignes + 1;
    end loop;

  else
    -- Codes de tablette : un jour, comme creer_code(). Invitations d'un parent : 30 jours, comme
    -- creer_invitation_parent(). Codes de groupe : 30 jours aussi, sauf si une famille attend encore la réponse de leur
    -- créateur. Les limites (3 codes à la fois, 10 demandes) ne comptent que des codes encore valables.
    if p_blanc then
      select (select count(*) from public.invitations i where i.cree_le < now() - interval '1 day'
          and i.famille_id not in (select private.familles_a_effacer()))
        + (select count(*) from public.invitations_parents i where i.cree_le < now() - interval '30 days')
        + (select count(*) from public.codes_grande_famille c where c.cree_le < now() - interval '30 days'
          and c.famille_id not in (select private.familles_a_effacer())
          and not exists (
            select 1 from public.grande_famille_membres m where m.code_id = c.id and m.accepte_le is null))
      into lignes;
      return;
    end if;
    delete from public.invitations i where i.cree_le < now() - interval '1 day';
    get diagnostics lignes = row_count;
    delete from public.invitations_parents i where i.cree_le < now() - interval '30 days';
    get diagnostics n = row_count;
    lignes := lignes + n;
    delete from public.codes_grande_famille c where c.cree_le < now() - interval '30 days'
      and not exists (select 1 from public.grande_famille_membres m where m.code_id = c.id and m.accepte_le is null);
    get diagnostics n = row_count;
    lignes := lignes + n;
  end if;
end
$$;

-- Le passage. Sans paramètre, il compte seulement. Au-delà de p_max_familles ou de p_max_comptes, il n'efface RIEN, de
-- aucun type, et l'écrit : après vérification, le propriétaire relance à la main avec un seuil plus haut.
create function private.effacer_chaque_jour(
  p_blanc boolean default true, p_max_familles integer default 2, p_max_comptes integer default 5
) returns void
language plpgsql security definer set search_path = '' set lock_timeout = '10s' as $$
declare
  passage constant timestamptz := clock_timestamp();
  blanc boolean := p_blanc is distinct from false;
  depart timestamptz;
  le_type text;
  n_familles integer;
  n_comptes integer;
  fait record;
  code text;
  regle text;
  la_table text;
begin
  -- deux passages en même temps : le second attend, puis ne trouve plus rien
  perform pg_advisory_xact_lock(hashtext('effacement_quotidien'));

  -- Le garde-fou. S'il n'arrive pas à compter, rien n'est effacé non plus.
  begin
    select count(*), count(c.famille) into n_comptes, n_familles from private.comptes_a_effacer() c;
    n_familles := n_familles + (select count(*) from private.familles_a_effacer());
    -- « is not true » : un seuil vide bloque aussi
    if (n_familles <= p_max_familles and n_comptes <= p_max_comptes) is not true then
      blanc := true;
      insert into private.effacements (passage_le, type, etat, a_blanc, familles, lignes)
      values (passage, 'passage', 'bloque', true, n_familles, n_comptes);
    end if;
  exception when others then
    get stacked diagnostics code = returned_sqlstate, regle = constraint_name, la_table = table_name;
    blanc := true;
    insert into private.effacements (passage_le, type, etat, a_blanc, erreur)
    values (passage, 'passage', 'erreur', true, concat_ws(' ', code, nullif(la_table, ''), nullif(regle, '')));
  end;

  foreach le_type in array array['familles', 'demandes', 'comptes', 'codes'] loop
    depart := clock_timestamp();
    begin
      select t.familles, t.lignes into fait from private.effacer_type(le_type, blanc) t;
      -- un contrôle remis à la fin de la transaction se fait ici : son refus n'annule que ce type
      set constraints all immediate;
      set constraints all deferred;
      insert into private.effacements (passage_le, type, etat, a_blanc, familles, lignes, duree_ms)
      values (passage, le_type, 'ok', blanc, fait.familles, fait.lignes,
        extract(epoch from clock_timestamp() - depart) * 1000);
    exception when others then
      get stacked diagnostics code = returned_sqlstate, regle = constraint_name, la_table = table_name;
      insert into private.effacements (passage_le, type, etat, a_blanc, duree_ms, erreur)
      values (passage, le_type, 'erreur', blanc, extract(epoch from clock_timestamp() - depart) * 1000,
        concat_ws(' ', code, nullif(la_table, ''), nullif(regle, '')));
    end;
  end loop;

  delete from private.effacements e where e.passage_le < now() - interval '400 days';
end
$$;

-- Le réglage est la tâche elle-même, dans pg_cron. Il n'est donc dans aucun export : une base restaurée n'efface rien.
create function private.mode_effacement() returns text
language sql stable security definer set search_path = '' as $$
  select coalesce((
    select case when j.command like '%p_blanc => false%' then 'actif' else 'blanc' end
    from cron.job j where j.jobname = 'effacement-quotidien' and j.active), 'arret')
$$;

create function private.regler_effacement(p_mode text) returns text
language plpgsql security definer set search_path = '' as $$
begin
  if p_mode is null or p_mode not in ('arret', 'blanc', 'actif') then
    raise exception 'mode attendu : arret, blanc ou actif' using errcode = '22023';
  end if;
  perform cron.unschedule(j.jobid) from cron.job j where j.jobname = 'effacement-quotidien';
  if p_mode <> 'arret' then
    -- 3 h 17 en heure universelle : 4 h 17 à Paris en hiver, 5 h 17 en été
    perform cron.schedule('effacement-quotidien', '17 3 * * *', case p_mode
      when 'actif' then 'select private.effacer_chaque_jour(p_blanc => false)'
      else 'select private.effacer_chaque_jour(p_blanc => true)' end);
  end if;
  return private.mode_effacement();
end
$$;

-- Tout va bien ? « retard » : aucun passage depuis 26 heures. « alerte » : erreur ou blocage au dernier passage.
-- « depassees » : familles dont la date est passée depuis plus d'un jour et qui ont encore des données, quelle qu'en soit
-- la cause. « etat » résume en un mot : « ok » seulement si la tâche est planifiée (à blanc ou active) et que rien de tout
-- cela n'est vrai.
create function private.sante_effacement() returns jsonb
language sql stable security definer set search_path = '' as $$
  select to_jsonb(s) || jsonb_build_object('etat',
    case when s.mode <> 'arret' and not s.retard and not s.alerte and s.depassees = 0 then 'ok' else 'alerte' end)
  from (
    select private.mode_effacement() as mode, p.dernier,
      coalesce(p.dernier < now() - interval '26 hours', true) as retard,
      exists (select 1 from private.effacements e where e.passage_le = p.dernier and e.etat <> 'ok') as alerte,
      (select count(*) from public.familles f
        where f.retrait_demande_le < now() - interval '8 days' and private.donnees_en_ligne(f.id) > 0) as depassees
    from (select max(j.passage_le) as dernier from private.effacements j) p) s
$$;

-- Ce que lit le veilleur GitHub, sans compte : un seul mot, « ok » ou « alerte ». Ses journaux sont publics : jamais un
-- nombre, une date, ni la raison.
create function public.etat_effacement() returns text
language sql stable security definer set search_path = '' as $$
  select private.sante_effacement() ->> 'etat'
$$;

-- Ce que lit l'administrateur.
create function public.suivi_effacement() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.est_administrateur() then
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

revoke all on function private.donnees_en_ligne(uuid), private.familles_a_effacer(), private.comptes_a_effacer(),
  private.demandes_a_effacer(), private.sante_effacement(), private.effacer_type(text, boolean), private.effacer_chaque_jour(boolean, integer, integer),
  private.mode_effacement(), private.regler_effacement(text) from public, anon, authenticated, service_role;
revoke all on function public.suivi_effacement(), public.etat_effacement() from public, anon;
grant execute on function public.suivi_effacement() to authenticated;
grant execute on function public.etat_effacement() to anon, authenticated;

select private.regler_effacement('blanc');
