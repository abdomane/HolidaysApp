# Zahrati - Muslim Kids Routine

(Dépôt : HolidaysApp.) Application web installable de suivi du programme de vacances d'enfants. Interface française et arabe.

## Développer

Il faut Node 24 ou plus, et Google Chrome pour les tests en local.

    npm ci
    npm run verifier                 # lint, format, textes, taille, tests
    npm run dev                      # développer
    npm run build                    # construire dist/, puis node scripts/serveur.mjs

## Documentation

- [Règles métier](docs/REGLES-METIER.md) et [modèle de données](docs/MODELE-DE-DONNEES.md)
- [Audit](docs/PHASE-0-AUDIT.md) et [organisation du dépôt](docs/ORGANISATION-DU-REPO.md)
- [Décisions d'architecture](docs/adr/)
