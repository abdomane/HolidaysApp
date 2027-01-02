# Base de données du suivi parent

La conception est dans [docs/securite/conception-supabase.md](../docs/securite/conception-supabase.md). Le dépôt
contient 21 migrations. D'après les notes du projet (2026-12-29), les 15 premières sont en production : à contrôler dans
Supabase. La 16 (effacement automatique), la 17 (rapports techniques), la 18 (connexion en deux étapes), la 19 (inviter une famille), la 20 (accord le plus récent) et la 21 (actions au même moment) ne sont installées nulle part. Les étapes et l'état de chaque projet sont dans [docs/MISE-EN-PRODUCTION.md](../docs/MISE-EN-PRODUCTION.md).

| Dossier ou fichier | Contenu                                                                                                                                                         |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `migrations/`      | 21 fichiers, 21 tables : suivi, accord, décors, listes, plans, défis, malus, groupes, et les règles d'accès (RLS)                                               |
| `functions/`       | `relier-tablette` et `accepter-invitation` : le compte d'une tablette, ou d'un parent, contre un code ; `inviter-famille` : l'administrateur invite une adresse |
| `tests/`           | tests pgTAP des règles et de l'appairage, sur des données fabriquées                                                                                            |
| `outils/`          | à lancer à la main : créer une famille ou rejoindre l'existante, essai de l'envoi, sauvegarde chiffrée                                                          |
| `config.jsonc`     | réglages de la base **locale** (inscription fermée, comme en ligne)                                                                                             |

## Tester en local

Il faut Docker Desktop démarré.

```sh
npx supabase db start    # première fois : télécharge la base
npx supabase db reset    # rejoue les migrations après un changement
npx supabase test db     # tests pgTAP
node supabase/tests/simultane.mjs   # deux actions au même moment, sur une base vide
node supabase/tests/envois-simultanes.mjs   # un envoi et une décision au même moment, sur une base vide
npx supabase db lint --schema public,private   # contrôle de nos fonctions
npx supabase stop        # arrête la base
```

La CI fait la même chose (`.github/workflows/db.yml`).

## Essayer l'envoi sur le projet de test

Écrit en ligne, sur le projet de **test** seulement : à lancer par le propriétaire, qui tape son mot de passe.

1. Le compte parent existe sur le projet de test et il est rattaché à une famille (`outils/rattacher-parent.sql`).
2. Depuis le dossier du dépôt : `node supabase/outils/essai-envoi.mjs`, puis l'adresse et le mot de passe du parent.
3. Toutes les lignes doivent commencer par `OK`, jusqu'à « ménage ».

Le script efface ses copies et retire ses tablettes. Il reste dans le projet de test deux tablettes « retirées », leurs
deux comptes techniques et parfois deux codes déjà utilisés : le parent n'a pas le droit de les effacer. Il donne aussi
l'accord de la famille d'essai, demande son retrait, puis le redonne.

## Sauvegarder la base en ligne

`outils/sauvegarde.mjs` : un export chiffré, vérifié en le remontant dans une base jetable. Le propriétaire le lance
lui-même, chaque semaine : [guide](../docs/SAUVEGARDE-DE-LA-BASE.md).

## Après une demande de retrait

L'envoi est déjà arrêté. Une fois la migration 16 installée **et activée**, la base efface seule les données en ligne 7
jours après la demande ([étapes](../docs/MISE-EN-PRODUCTION.md), [étude](../docs/securite/conception-effacement.md)).
D'ici là, ou si elle est arrêtée : `outils/effacer-apres-retrait.sql` montre les demandes, puis efface.
Des exports chiffrés peuvent encore les contenir : ils se suppriment au bout de 14 jours (guide ci-dessus, partie 4).

## Jamais dans le dépôt

Ni mot de passe de la base, ni clé `service_role` ou `sb_secret_`, ni export de données réelles.
