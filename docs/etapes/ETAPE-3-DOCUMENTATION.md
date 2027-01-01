# Étape 3 — Endroits à mettre à jour dans la documentation

> **Traitée le 2026-12-31** (branche `docs/architecture-echelle`). Les documents anciens ont reçu un bandeau daté ;
> leur texte n’a pas été réécrit. Restent au propriétaire : contrôler les migrations dans Supabase, et relire
> `politique-confidentialite-projet.md`, laissé tel quel. Une correction à cet inventaire : l’ordre L0 à L7 de l’audit
> n’est plus le plan. L5 vient après la séparation des modules, la bascule et l’essai par deux familles (`CLAUDE.md`).

Ce fichier recense les endroits à corriger manuellement. Les numéros de ligne sont ceux du 2026-12-30.

Au 2026-12-30, le dépôt contient **15 fichiers de migration SQL** dans `supabase/migrations/`. Ce nombre ne dit pas
lesquelles sont réellement installées sur les projets en ligne : vérifier les projets test et production avant de
modifier leurs statuts dans la documentation.

## 1. État de Supabase et migrations

- `supabase/README.md:4` — annonce que les migrations 1 à 10 sont installées sur les deux projets. Vérifier l’état
  actuel de chaque projet et mettre à jour séparément le nombre de migrations présentes dans le dépôt et celles
  installées en ligne.
- `supabase/README.md:8` — la description parle de « 10 tables ». Clarifier le contenu actuel sans confondre nombre de
  migrations et nombre de tables.
- `docs/MISE-EN-PRODUCTION.md:14-18` — le tableau d’état s’arrête aux migrations 1 à 10.
- `docs/MISE-EN-PRODUCTION.md:40-80` — vérifier les cases de statut des migrations 11 à 15 pour test et production
  auprès des projets concernés. Ne pas les cocher sur la seule base de la présence des fichiers SQL.
- `docs/MISE-EN-PRODUCTION.md:83` — vérifier si la condition « après les migrations 11 à 14 » doit inclure la migration
  15 et les autres étapes de publication.

## 2. Audit initial : le garder comme photographie historique

`docs/PHASE-0-AUDIT.md` date du 2026-12-20 et décrit une version antérieure. Il vaut mieux le marquer clairement comme
audit historique et ajouter un lien vers les références actuelles, plutôt que réécrire ses mesures passées.

- `:1-24`, `:39-56` — version auditée, résumé, ancien statut Firebase et défauts connus à cette date.
- Sections 4 à 8 (`:75-190` environ) — cartographie de l’ancien monolithe, schéma de données v2 et règles antérieures.
- Sections 10 à 13 (`:225-330` environ) — sécurité, tests absents, défauts F-01 à F-11 et plan L0-L7 : plusieurs
  affirmations sont dépassées, notamment F-05 et l’absence de tests.
- `:364-365` — environnements décrits comme antérieurs à Vite et Supabase.

Pour l’état actuel, croiser avec `docs/MODELE-DE-DONNEES.md`, `docs/REGLES-METIER.md`, `docs/HISTORIQUE.md` et
`docs/adr/0005-une-seule-base.md`.

## 3. Architecture : distinguer la cible de l’état réel

- `docs/ORGANISATION-DU-REPO.md` est daté du 2026-12-20 et décrit une arborescence cible. Si ce document doit rester une
  référence courante, actualiser la différence entre le code présent et les recommandations :
  - sections 1 à 4 : architecture, dossiers et phases prévus ;
  - section 7 : CI et tests décrits comme Vitest alors que la configuration du dépôt utilise Playwright.
- Conserver les décisions et propositions historiques comme telles ; ne pas présenter une cible prévue comme un fait
  déjà réalisé.

## 4. Données personnelles et fin de Firebase

- `docs/securite/rgpd-note-courte.md:1-5` — dit que les comptes ne sont pas encore codés et que Firebase est encore
  utilisé.
- `docs/securite/rgpd-note-courte.md:47-52` — présente la migration 14 comme restant à installer avant l’ouverture.
- `docs/securite/rgpd-note-courte.md:62-77` — la liste des sous-traitants et la date de fin de Firebase sont à
  réconcilier avec la situation actuelle.
- `docs/securite/rgpd-dossier.md:132-160` — date de fin de Firebase et tâches associées : actualiser seulement après
  confirmation de l’état du projet et des tablettes.
- `docs/securite/rgpd-dossier.md:167` — vérifier le statut de la suppression de compte (migration 14).
- `docs/securite/politique-confidentialite-projet.md:1-10` — vérifier les mentions « pas encore publiée » et les
  conditions de publication, notamment la fin de Firebase, les courriels et les fonctionnalités déjà livrées.

## 5. Conceptions à marquer comme historiques ou dépassées

Ces documents décrivent des plans de transition Firebase → Supabase. Garder leur contexte historique, mais signaler
clairement les étapes déjà réalisées ou abandonnées :

- `docs/securite/conception-plans-telephone.md:239-245` — dit que les défis passent encore par Firebase.
- `docs/securite/conception-invitations.md:265-271,334` — ancienne analyse de la clé Firebase partagée et de son retrait.
- `docs/securite/conception-synchro-reglages.md:29,143` — plan de migration des malus et défis depuis Firebase.
- `docs/securite/conception-grandes-familles.md:70-84,100-106` — étapes prévues pour transférer les données et effacer
  Firebase.
- `docs/securite/conception-supabase.md:127,297,442-446` — mentions de données qui resteraient sur Firebase jusqu’à une
  phase ultérieure.

## À garder comme références chronologiques

- `docs/HISTORIQUE.md` et `docs/adr/0005-une-seule-base.md` consignent des décisions passées : ne pas effacer leur
  contexte historique.
- `docs/MODELE-DE-DONNEES.md` décrit déjà des migrations ultérieures, dont 11, 12 et 15 ; s’en servir pour comparer les
  descriptions, sans en déduire leur installation en production.
