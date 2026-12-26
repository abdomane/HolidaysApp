-- Efface les données en ligne des familles qui ont demandé le retrait (« Demander le retrait » dans l'application).
-- À coller dans le tableau de bord Supabase (« SQL Editor »). L'effacement est définitif : lance d'abord la partie 1.
-- Il reste la ligne de la famille (accord et retrait datés) et le compte du parent, sans aucune donnée d'enfant.

-- 1. Les retraits demandés, et ce qui sera effacé.
select f.id as famille, f.retrait_demande_le,
  (select count(*) from public.copies c where c.famille_id = f.id) as copies,
  (select count(*) from public.demandes d where d.famille_id = f.id) as demandes,
  (select count(*) from public.reglages r where r.famille_id = f.id) as reglages,
  (select count(*) from public.participants p where p.famille_id = f.id) as participants,
  (select count(*) from public.malus_notes n where n.famille_id = f.id) as malus,
  (select count(*) from public.defis d where d.famille_id = f.id) as defis,
  (select count(*) from public.appareils a where a.famille_id = f.id) as tablettes
from public.familles f
where f.retrait_demande_le is not null
order by f.retrait_demande_le;

-- 2. L'effacement : enlève les deux tirets de chaque ligne, puis relance.
-- begin;
-- delete from public.copies where famille_id in
--   (select f.id from public.familles f where f.retrait_demande_le is not null);
-- delete from public.demandes where famille_id in
--   (select f.id from public.familles f where f.retrait_demande_le is not null);
-- delete from public.reglages where famille_id in
--   (select f.id from public.familles f where f.retrait_demande_le is not null);
-- delete from public.participants where famille_id in
--   (select f.id from public.familles f where f.retrait_demande_le is not null);
-- delete from public.malus_notes where famille_id in
--   (select f.id from public.familles f where f.retrait_demande_le is not null);
-- delete from public.defis where famille_id in
--   (select f.id from public.familles f where f.retrait_demande_le is not null);
-- delete from auth.users where id in (select a.compte_id from public.appareils a
--   join public.familles f on f.id = a.famille_id where f.retrait_demande_le is not null);
-- commit;
