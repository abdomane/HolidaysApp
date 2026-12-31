# Étape 1 — Repères pour le nettoyage Firebase

> **Fait le 2026-12-31** (branche `chore/retrait-firebase`) : le champ `sync` n'est plus traité à part, les tests et
> les guides sont à jour. Ce qui suit est l'inventaire d'avant.

Cet inventaire garde la trace de l’étape sans appliquer de nettoyage. Le propriétaire a indiqué que Firebase est
obsolète, que Supabase est la base utilisée et que le nettoyage général est déjà dans son backlog. Les changements
temporaires de fixtures Firebase ont été annulés ; aucun de ces changements n’est conservé.

## Code et tests à examiner dans le backlog

| Emplacement                                                                        | Rôle du reste Firebase                                                               | Précaution avant retrait                                                                                                               |
| ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------- |
| `src/state/schema.js:519`                                                          | Reconnaît l’ancienne configuration `sync` et la quitte lors de la normalisation.     | Vérifier si des tablettes ou sauvegardes peuvent encore contenir ce format.                                                            |
| `tests/e2e/famille.spec.js:221-232`                                                | Vérifie qu’une tablette à l’ancienne base la quitte sans perdre ses données locales. | Ne supprimer le test qu’après décision sur la compatibilité des anciennes tablettes.                                                   |
| `tests/e2e/sauvegarde.spec.js:59-60`                                               | Fixture d’ancienne sauvegarde contenant une configuration Firebase.                  | Préserve la couverture de restauration des anciennes sauvegardes.                                                                      |
| `tests/unit/normaliser.spec.js:162`                                                | Vérifie le retrait de `sync` à la normalisation.                                     | À garder si les sauvegardes anciennes restent prises en charge.                                                                        |
| `tests/unit/copie.spec.js:28`                                                      | Données sentinelles pour vérifier le traitement d’une ancienne configuration.        | Vérifier les assertions associées avant de changer la fixture.                                                                         |
| `tests/unit/anonymiser.spec.js:8`                                                  | Vérifie l’anonymisation d’une configuration Firebase fabriquée.                      | Ce test protège aussi contre la fuite de données de synchronisation.                                                                   |
| `tests/legacy/LISEZMOI.md`, `test7.py`, `test8.py`, `test11_risks.py`, `fakefb.py` | Ancien banc exploratoire et faux serveur Firebase.                                   | Confirmer qu’aucun usage n’en reste avant de retirer ces outils.                                                                       |
| `LISEZMOI.txt:75-81`                                                               | Anciennes instructions de création/configuration Firebase.                           | Corriger le guide parent s’il est encore distribué.                                                                                    |
| `CLAUDE.md:28,56,70,158`                                                           | Références Firebase dans l’état technique et les instructions de test.               | Actualiser après confirmation de l’état réel ; ne pas recopier ces anciennes instructions.                                             |
| `supabase/config.jsonc:412-416`                                                    | Exemple de fournisseur Firebase Auth dans la configuration Supabase.                 | Vérifier séparément s’il est activé : ce n’est pas la base Realtime Database.                                                          |
| `supabase/migrations/20261226000012_defis_malus.sql:1`                             | Commentaire historique sur la fonctionnalité que la migration remplace.              | Ne pas réécrire une migration déjà publiée ; corriger le commentaire seulement si nécessaire et compatible avec la politique du dépôt. |

## Documents historiques

- `docs/adr/0003-firebase-provisoire.md` — décision initiale ; conserver comme trace historique.
- `docs/adr/0005-une-seule-base.md` — décision qui remplace la précédente ; garder son contexte.
- `docs/PHASE-0-AUDIT.md` et `docs/ORGANISATION-DU-REPO.md` — anciennes descriptions et cibles ; leur mise à jour est
  recensée dans `docs/etapes/ETAPE-3-DOCUMENTATION.md`.
- Les plans de transition et documents de confidentialité concernés sont recensés dans
  `docs/etapes/ETAPE-3-DOCUMENTATION.md`, sections 4 et 5. Les corriger selon l’état confirmé, sans effacer leur historique.

## Ordre suggéré

1. Confirmer que toutes les tablettes ont quitté Firebase et que les sauvegardes anciennes à restaurer sont identifiées.
2. Décider si la compatibilité de lecture des anciennes données doit rester ; distinguer code d’exécution, tests de
   migration et outils exploratoires.
3. Mettre à jour les instructions opérationnelles et les documents courants ; conserver les ADR et migrations publiées.
4. Appliquer le nettoyage depuis le backlog du propriétaire, avec tests adaptés au périmètre retenu.

Ce document ne constitue pas un feu vert pour supprimer les tests de compatibilité, modifier les migrations, fermer un
projet distant ou effacer des données.
