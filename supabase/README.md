# Base de données du suivi parent

La conception est dans [docs/securite/conception-supabase.md](../docs/securite/conception-supabase.md). Les
migrations et la fonction sont appliquées au projet de test, pas encore à la production.

| Dossier ou fichier | Contenu                                                              |
| ------------------ | -------------------------------------------------------------------- |
| `migrations/`      | les 7 tables, leurs règles d'accès (RLS), puis l'appairage           |
| `functions/`       | `relier-tablette` : crée le compte d'une tablette contre un code     |
| `tests/`           | tests pgTAP des règles et de l'appairage, sur des données fabriquées |
| `outils/`          | à lancer à la main : rattacher un compte parent à une famille        |
| `config.jsonc`     | réglages de la base **locale** (inscription fermée, comme en ligne)  |

## Tester en local

Il faut Docker Desktop démarré.

```sh
npx supabase db start    # première fois : télécharge la base
npx supabase db reset    # rejoue les migrations après un changement
npx supabase test db     # tests pgTAP
npx supabase db lint --schema public,private   # contrôle de nos fonctions
npx supabase stop        # arrête la base
```

La CI fait la même chose (`.github/workflows/db.yml`).

## Jamais dans le dépôt

Ni mot de passe de la base, ni clé `service_role` ou `sb_secret_`, ni export de données réelles.
