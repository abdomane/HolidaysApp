# Étape 8 — Mesures et optimisation légère

Inventaire de lecture seule pour préparer le lot L6. Aucun calcul, seuil ou comportement n’est modifié ici.
L’optimisation L6 reste reportée après le Ramadan, conformément au plan du dépôt.

## 1. Ce qui est déjà connu

`docs/PHASE-0-AUDIT.md` rapporte une mesure historique du 2026-12-20 : avec 8 enfants, 61 jours chacun et 8 défis,
chargement à 214 ms, changement d’onglet à 77–103 ms, écran Défis à 32–57 ms et environ 6 Mo de mémoire JavaScript.
Cette mesure concernait une ancienne version ; ce n’est pas une référence de performance du code actuel.

`tests/legacy/test10_perf.py` contient un script exploratoire sans assertions. Il peut aider à retrouver la méthode de
mesure, mais ses sélecteurs et ses résultats ne sont pas un contrôle automatisé actuel.

## 2. Piste L6 ciblée : l’écran Défis

Le seul travail d’optimisation proposé dans le plan L6 est d’éviter de recalculer les plans et statistiques plusieurs
fois pour un même enfant pendant l’affichage des défis :

- `src/ui/views/defis.js` — parcourt les défis et construit chaque fiche ; les classements et statistiques sont
  demandés pendant ce rendu.
- `src/regles/famille.js` — prépare le contexte des enfants et délègue les calculs aux règles métier.
- `src/core/defis.js` — `parJour`, `dStats` et `standings` parcourent les journées et calculent les résultats.

**Piste à évaluer après le Ramadan** : préparer une fois par affichage les données réutilisables par enfant et défi,
puis les partager pendant le rendu. Garder ce cache limité à ce rendu ; un cache global ou persistant risquerait
d’afficher des données périmées après une synchronisation, un changement de jour ou de plan.

## 3. Comment mesurer sans inventer un seuil

Avant de modifier le calcul, refaire une mesure sur la construction actuelle avec un jeu de données fabriqué et chargé
(8 enfants, 61 jours et plusieurs défis). Noter :

- appareil, navigateur, version de la construction et taille du jeu de données ;
- temps d’ouverture de l’écran Défis et temps d’interaction, séparément ;
- médiane et dispersion sur plusieurs répétitions, en distinguant premier chargement et répétitions ;
- mémoire seulement si le navigateur de mesure l’expose de façon fiable.

Comparer ensuite la même mesure après le changement. Ne pas transformer les valeurs de l’audit 2026 en seuils : elles
proviennent d’une autre version et d’un script exploratoire.

## 4. Tests de comportement à préserver

- `tests/unit/defi-mission.spec.js` — classements de défis sur des données fabriquées ; complète les tests de règles
  métier dans `tests/unit/`.
- `tests/e2e/defis-telephone.spec.js` — parcours des défis depuis le téléphone parent ; utile pour vérifier qu’un
  changement adjacent ne casse pas cette interface, mais ne mesure pas le rendu local de l’écran Défis.
- Les règles métier et les résultats affichés doivent rester identiques avant/après ; une optimisation ne doit changer
  ni le classement, ni les prix, ni les étoiles.

## Ordre suggéré

1. Attendre la reprise du lot L6 prévue dans le plan du dépôt.
2. Établir une mesure reproductible sur la version actuelle, sans données réelles.
3. N’optimiser que le calcul répété repéré dans le rendu des défis.
4. Comparer les résultats métier et la mesure avec le même jeu de données.
5. Si le gain n’est pas mesurable ou si le cache rend le code fragile, ne pas garder la complexité ajoutée.
