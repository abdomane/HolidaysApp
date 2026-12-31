# Étape 0 — Synthèse et ordre des suites

> **Ordre remplacé le 2026-12-31** par celui que le propriétaire a validé : voir « Plan de travail » dans `CLAUDE.md`.
> Le retrait des restes de Firebase en fait maintenant partie, et L5 n’attend plus la fin du Ramadan.

Ce document regroupe les inventaires des étapes 2 à 9 en un ordre de travail. C’est une aide à la décision, pas une
autorisation de publier ni une demande de modifier les sources.

## Priorités

### 1. Confirmer les faits avant toute ouverture hors de la famille

Commencer par `docs/etapes/ETAPE-7-CONFIDENTIALITE.md` : le propriétaire confirme l’état réel des services, des migrations,
des textes, des procédures de retrait et de suppression, puis relit l’AIPD et décide des risques restants. Tant que ces
points ne sont pas confirmés, ne pas interpréter les anciennes cases ou dates comme un feu vert.

La vérification dépend de faits et décisions du propriétaire ; elle ne se remplace pas par une modification de code.

### 2. Vérifier les réglages GitHub et mettre les documents à jour

- Dans GitHub, confirmer les protections de branches, les checks requis, les secrets de publication et la gestion des
  mises à jour de dépendances, comme recensé dans `docs/etapes/ETAPE-9-MAINTENANCE-CI.md`.
- Après confirmation, actualiser les descriptions historiques visées dans `docs/etapes/ETAPE-3-DOCUMENTATION.md` et
  `docs/etapes/ETAPE-9-MAINTENANCE-CI.md`. Conserver les constats anciens comme historiques, ne pas les réécrire en faits
  actuels.

### 3. Traiter les améliorations de code par petites PR indépendantes

- `docs/etapes/ETAPE-2-TRADUCTIONS.md` — appliquer seulement les propositions retenues, après relecture arabophone et avec
  tests français/arabe.
- `docs/etapes/ETAPE-4-ARCHITECTURE.md` — découpler les frontières une par une ; commencer par le cycle `state` ↔ `ui`, puis
  les liens entre `sync` et `ui`. Garder les comportements inchangés.
- `docs/etapes/ETAPE-5-TESTS-ET-PUBLICATION.md` — ajouter le test de réponses réseau retardées/réordonnées uniquement s’il
  couvre toujours une lacune réelle.
- `docs/etapes/ETAPE-8-PERFORMANCES.md` — mesurer sur la version actuelle avant d’optimiser. L’optimisation L6 reste après
  Ramadan ; le registre L5 reste prioritaire sur L6 selon le plan du dépôt.

Les contrôles de parcours de `docs/etapes/ETAPE-6-PARCOURS-ACCESSIBILITE.md` sont une vérification récurrente, en particulier
pour l’arabe RTL et les appareils utilisés par la famille, et non une raison de refaire les écrans déjà couverts.

## Viser une note technique de 9/10

La note actuelle de 7,5/10 est une appréciation, pas une mesure officielle. Pour viser environ 9/10, les améliorations
les plus rentables seraient :

1. **Raccourcir la boucle locale des tests** : séparer les tests purs de `tests/unit/` de la configuration E2E, afin
   qu’ils n’aient pas à construire et démarrer le serveur de l’application. Ajouter des commandes ciblées par domaine ;
   garder la suite complète pour le contrôle avant commit et la CI.
2. **Rendre les frontières de modules explicites** : retirer le cycle `state` ↔ `ui`, réduire les imports `sync` ↔
   `ui`, puis ajouter des règles ESLint qui empêchent ces dépendances de revenir.
3. **Renforcer les tests de cohérence aux frontières** : stockage/normalisation/restauration, échanges entre tablettes,
   et règles RLS Supabase. Ajouter seulement les cas manquants, sans dupliquer les tests métier déjà présents.
4. **Améliorer le typage progressivement** : commencer par `core/` ou `state/` avec TypeScript ou JSDoc vérifié, si cela
   clarifie réellement les contrats ; ne pas convertir toute l’interface d’un coup.
5. **Optimiser uniquement sur mesure** : établir une référence reproductible, puis traiter le recalcul des défis après
   L5 et au moment prévu pour L6.

Il n’est pas nécessaire d’ajouter un framework d’interface ni de remplacer JavaScript partout pour atteindre cet
objectif. Refaire la note après ces changements, les vérifications ciblées et une CI stable ; aucun ensemble de tâches
ne garantit mécaniquement un score précis.

## Ce qui reste volontairement hors de ce plan

- Le nettoyage Firebase de l’étape 1 a été laissé au backlog du propriétaire ; aucune modification correspondante
  n’est conservée.
- Aucun statut distant (migrations, réglages GitHub, comptes, publication) n’est affirmé par ces inventaires.
- Aucune ouverture à d’autres familles, publication, fusion ou modification métier n’est autorisée par ce document.
- Les règles métier restent protégées par les tests de caractérisation : toute correction qui les changerait exige un
  accord explicite.

## Règle de livraison

Un lot à la fois, branche et PR séparées, tests ciblés pendant le travail, puis `npm run verifier` une seule fois avant
un commit. Attendre la CI verte ; ne rien pousser ni fusionner sans demande explicite du propriétaire.
