# Étape 9 — Entretien du dépôt et des workflows

Inventaire à vérifier manuellement. Aucun workflow, réglage GitHub ou fichier de dépendances n’est modifié ici.

## 1. Workflows actuellement présents

- `.github/workflows/ci.yml` — lance lint, formatage, vérification des textes, build, budgets et Playwright sur les PR ;
  il est aussi appelé avant les publications.
- `.github/workflows/db.yml` — teste les migrations et règles Supabase sur une base jetable, après les changements
  `supabase/**`, sur `main`/`dev`, ou manuellement. Ce n’est pas un contrôle des projets distants ; voir
  `docs/etapes/ETAPE-5-TESTS-ET-PUBLICATION.md`.
- `.github/workflows/deploy-dev.yml` — après un push sur `dev`, vérifie puis publie la version d’essai, si les secrets
  Cloudflare requis sont configurés.
- `.github/workflows/deploy.yml` — après un push sur `main`, vérifie puis publie sur Cloudflare et, si la nouvelle
  adresse répond, sur l’ancienne adresse GitHub Pages.
- `.nvmrc` et `package.json` — fixent Node 24 comme version de développement et exigent Node 24 ou plus ; les
  workflows utilisent le fichier `.nvmrc` et `npm ci`.

## 2. Documentation et réglages à réconcilier

- `docs/ORGANISATION-DU-REPO.md`, section « Intégration continue » — décrit encore Vitest alors que le dépôt utilise
  Playwright (`package.json`, `playwright.config.js`, `ci.yml`). Il présente aussi Dependabot hebdomadaire et l’analyse
  des secrets comme activés.
- Aucun `.github/dependabot.yml` n’est présent dans l’arborescence. Vérifier les réglages GitHub du dépôt avant
  d’affirmer que les mises à jour automatiques de dépendances sont activées ; corriger le document ou décider de les
  mettre en place.
- `docs/HISTORIQUE.md` conserve une ancienne liste d’actions GitHub à mettre à niveau. Les workflows actuels utilisent
  déjà `checkout@v4`, `setup-node@v4` et `upload-pages-artifact@v3`. Vérifier les journaux CI pour déterminer si
  l’avertissement historique sur Node 20 existe encore avant de modifier cette note.
- Les permissions obligatoires des checks, la protection des branches, les environnements et l’existence des secrets
  Cloudflare sont configurés dans GitHub, pas dans ces fichiers. Leur état actuel n’est pas établi par cet inventaire.

## 3. Routine d’entretien proposée

1. Vérifier périodiquement les mises à jour de `package-lock.json`, de Node et des actions GitHub ; les examiner en PR
   avec les tests CI, sans mise à jour automatique non relue.
2. Garder les références de versions fixes des outils de publication cohérentes avec leurs mises à jour planifiées.
3. Vérifier dans GitHub que les PR vers `dev` et `main` ne peuvent pas être fusionnées sans les checks voulus, et que
   les secrets sont limités aux workflows qui en ont besoin.
4. Après une publication, confirmer dans GitHub Actions le résultat de la CI et de la publication, puis vérifier la
   version servie. Ne jamais utiliser un succès de build local comme preuve de publication.
5. Actualiser `docs/ORGANISATION-DU-REPO.md` et `docs/HISTORIQUE.md` seulement après vérification des réglages et
   journaux actuels ; garder l’historique clairement daté.

Cette étape complète l’inventaire des tests et publications de l’étape 5 ; elle ne demande ni déploiement, ni changement
de secrets, ni modification des protections GitHub.
