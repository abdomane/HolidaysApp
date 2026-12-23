-- Un parent répond aussi, depuis son téléphone, à une demande de récompense (conception-synchro-reglages.md, § 8).
-- Les étoiles sont déjà réservées par la tablette : la demande ne porte ni prix ni nombre d'étoiles.
alter table public.demandes
  drop constraint demandes_type_check,
  add constraint demandes_type_check check (type in ('habitude', 'action', 'conversion', 'recompense'));
