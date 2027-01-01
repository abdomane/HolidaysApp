# Zahrati - Muslim Kids Routine

(Dépôt : HolidaysApp.) Application web installable de suivi du programme de vacances d'enfants. Interface française et arabe.

## Développer

Il faut Node 24 ou plus, et Google Chrome pour les tests en local.

    npm ci
    npm run verifier                 # lint, format, textes, taille, tests (voir « Tests »)
    npm run dev                      # développer
    npm run build                    # construire dist/, puis node scripts/serveur.mjs

## Tests

Durées mesurées le 2026-12-31 sur le poste de développement (4 cœurs), chargé : elles varient du simple au double.

| Commande | Ce qu'elle lance | Durée |
| --- | --- | --- |
| `npm run test:rapide` | les 277 tests de calcul de `tests/unit/`, sans construction, serveur ni navigateur | 40 à 55 s |
| `npm run test:rapide -- pieces plans` | les seuls fichiers de `tests/unit/` dont le nom contient un de ces mots | environ 10 s |
| `npm test -- famille` | construit l'application, puis les tests de tous les dossiers dont le nom de fichier contient ce mot | selon le mot |
| `npm test` | **tous** les tests : calcul, caractérisation et bout en bout (Chrome) | 51 min, avec trois suites à la fois sur le poste |
| `npm run verifier` | lint, format, textes, construction, taille, puis tous les tests | celle de `npm test`, plus 1 à 2 min |

Sur le poste, on lance les tests liés au changement, puis `npm run lint`, `npm run format:check` et `npm run textes`
avant de pousser ; la suite complète est faite par GitHub, verte avant toute fusion.

Chaque dossier de travail a son port de test ; la variable `PORT_TESTS` l'impose, la CI garde 8765.

La CI lance `npm test` : tous les tests, `tests/unit/` compris. Un test qui ouvre une page va dans `tests/e2e/` (le lint
le refuse dans `tests/unit/`).


## Documentation

- [Règles métier](docs/REGLES-METIER.md) et [modèle de données](docs/MODELE-DE-DONNEES.md)
- [Organisation du dépôt](docs/ORGANISATION-DU-REPO.md), et [audit de décembre 2026](docs/PHASE-0-AUDIT.md) (historique)
- [Décisions d'architecture](docs/adr/)
