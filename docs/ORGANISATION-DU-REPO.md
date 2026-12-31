# Zahrati — Organisation du dépôt

> **État au 2026-12-31.** Les sections 6 (environnements), 7 (intégration continue) et 8 (conventions) servent encore.
> Les autres sont la **cible imaginée le 20 décembre 2026**, gardée comme trace. Ce qui diffère dans le code :
>
> - Playwright est le seul outil de test (pas de Vitest) ; le code est en JavaScript, sans TypeScript ;
> - pas de dossier `src/features/` : comptes, familles et groupes sont dans `src/sync/supabase/` et `src/ui/views/` ;
> - `ui/` importe `sync/` directement, et `state/` et `sync/` importent `ui/` : à séparer
>   ([étape 4](etapes/ETAPE-4-ARCHITECTURE.md)) ;
> - pas de `LICENSE`, de modèles d'issues ni de `dependabot.yml`.
>
> La suite de l'architecture est dans [l'ADR 0007](adr/0007-architecture-par-paliers.md), l'ordre de travail dans
> [CLAUDE.md](../CLAUDE.md).

Date : 20 décembre 2026
Complète `PHASE-0-AUDIT.md`. Objectif : une structure qui accueille toutes les évolutions de la feuille de route (Supabase, familles, migration, synchronisation, freemium, communauté) **sans réécriture** à chaque phase, et qui permette de passer du fichier unique actuel à des modules **sans jamais casser les tablettes en service**.

---

## 1. Principes

1. **Les dépendances vont dans un seul sens** : `ui` → `state` → `core`, et `sync` → `state` → `core`. `core` ne dépend de rien : ni du navigateur, ni du réseau, ni de l'interface. C'est ce qui permet de rejouer les mêmes règles sur un serveur ou dans un test.
2. **Un dossier par responsabilité**, pas par type de fichier. Une nouvelle fonctionnalité (compte, plans, communauté) arrive dans `src/features/<nom>/`, sans toucher aux dossiers existants.
3. **Rien de secret dans le dépôt, qui sera public.** Les clés publiques par conception (clé « anon » Supabase) sont admises ; la clé `service_role`, les mots de passe et jetons n'y entrent jamais.
4. **Zéro donnée personnelle dans le dépôt** : ni prénoms réels, ni sauvegardes réelles, ni captures montrant une clé de famille.
5. **Chaque étape reste déployable** : on déplace du code par petites *pull requests* vertes, pas en une réécriture.

---

## 2. Outillage proposé

| Besoin | Choix | Pourquoi | Alternative |
|---|---|---|---|
| Assemblage | **Vite** (JavaScript « vanilla ») | Modules, serveur de développement, variables d'environnement par mode (local / staging / production), nécessaire pour embarquer le client Supabase | `esbuild` seul : plus léger, mais sans variables d'environnement ni serveur de développement |
| Tests unitaires | **Vitest** | Même configuration que Vite | Node `node:test` |
| Tests de bout en bout | **Playwright** | Déjà utilisé dans mes scripts de vérification | — |
| Qualité | **ESLint 9** + **Prettier** | Rend les lignes de 1 400 caractères impossibles ; règle d'architecture sur `core/` | — |
| Typage | **TypeScript progressif** : `core/`, `state/`, `sync/` en `.ts` dès leur création ; `ui/` reste en `.js` jusqu'à stabilisation | Les types servent de contrat avec Supabase (types générés) | JSDoc + `// @ts-check` seulement |
| Base de données (Phase 1) | **Supabase CLI** + tests **pgTAP** | Déjà prévus par la feuille de route | — |
| Intégration continue | **GitHub Actions** | Gratuit pour un dépôt public | — |

Ce sont des **recommandations à valider** (§9), pas des faits accomplis.

---

## 3. Arborescence cible

```
HolidaysApp/
├─ README.md                    Présentation, installation, commandes, liens vers docs/
├─ LICENSE                      À décider avant de rendre le dépôt public (§9)
├─ package.json  package-lock.json  .nvmrc  .editorconfig  .gitignore
├─ vite.config.js               base '/HolidaysApp/' pour GitHub Pages
├─ eslint.config.js  .prettierrc
├─ index.html                   Coquille minimale (structure des écrans, sans script en ligne)
│
├─ public/                      Copiés tels quels : manifest.json, icônes, sw.js
│
├─ src/
│  ├─ main.js                   Démarrage : charger l'état, brancher l'interface, enregistrer le SW
│  │
│  ├─ core/                     DOMAINE PUR : aucune dépendance au DOM, au réseau ni à localStorage
│  │  ├─ dates.js  ids.js
│  │  ├─ plan.js                Planning, jours de repos, types de jour
│  │  ├─ memorisation.js        Sourate, versets, récitations
│  │  ├─ etoiles.js             Barème, solde, malus
│  │  ├─ badges.js              Règles et seuils (sans libellés)
│  │  ├─ recompenses.js
│  │  ├─ defis.js               Classement équitable, défi d'équipe, prix
│  │  └─ journal.js             Registre d'événements d'étoiles (lot L5)
│  │
│  ├─ data/                     Données statiques
│  │  ├─ sourates.js  juz.js  themes.js  icones.js
│  │  ├─ recompenses-defaut.js  malus-defaut.js
│  │  └─ vacances.config.js     Dates de vacances par défaut (aujourd'hui en dur, F-07)
│  │
│  ├─ state/                    L'état de l'application et son stockage
│  │  ├─ schema.js              Normalisation + rapport d'anomalies (remplace les 9 normXxx)
│  │  ├─ migrations.js          v1 → v2 → v3 (une fonction par version, testée)
│  │  ├─ store.js               Le store et ses sélecteurs
│  │  ├─ persistence.js         Adaptateur localStorage, puis IndexedDB (Phase 4)
│  │  └─ sauvegarde.js          Export / restauration, avec copie préalable (F-03, F-04)
│  │
│  ├─ sync/                     Tout ce qui parle à un serveur
│  │  ├─ famille.js             Défis et malus entre tablettes reliées
│  │  └─ supabase/              client.js, auth.js, familles.js, realtime.js, outbox.js (Phases 1 à 4)
│  │
│  ├─ i18n/                     L(), G(), N(), pl() ; contrôle de parité français/arabe
│  │
│  ├─ ui/
│  │  ├─ views/                 aujourdhui.js  sourate.js  jardin.js  tresor.js  defis.js  parent/
│  │  ├─ components/            sheet.js  toast.js  collier.js  fleur.js  confettis.js  qr.js
│  │  ├─ actions.js             Les 92 actions, réparties par domaine
│  │  └─ events.js
│  │
│  ├─ features/                 NOUVELLES fonctionnalités, une par dossier
│  │  ├─ compte/                Phase 2 : inscription, connexion, appareils
│  │  ├─ famille/               Phase 2 : parents, invitations, rôles
│  │  ├─ plans/                 Phase 5 : offres, quotas
│  │  └─ communaute/            Phase 6 : bibliothèque de programmes, défis entre familles
│  │
│  ├─ vendor/                   Code tiers copié : encodeur QR actuel
│  └─ styles/                   tokens.css  base.css  vues/*.css  polices/ (WOFF2 en fichiers)
│
├─ supabase/                    PHASE 1 et suivantes
│  ├─ config.toml
│  ├─ migrations/               Une migration SQL versionnée par évolution
│  ├─ functions/                Fonctions serveur (Phase 5, paiements)
│  ├─ seed.sql
│  └─ tests/                    pgTAP : isolement entre familles, rôles
│
├─ tests/
│  ├─ unit/                     Vitest : core, state, sync
│  ├─ caracterisation/          Résultats actuels figés (étoiles, badges, plan, défis)
│  ├─ e2e/                      Playwright : parcours de la section 14 de l'audit
│  ├─ faux-serveur/             Faux Firebase (existant), puis faux Supabase si utile
│  └─ fixtures/                 Jeux JSON anonymisés + script de génération
│
├─ scripts/                     anonymiser.mjs, mesurer.mjs (taille, ESLint, doublons)
│
├─ docs/
│  ├─ PHASE-0-AUDIT.md  ORGANISATION-DU-REPO.md
│  ├─ MODELE-DE-DONNEES.md  REGLES-METIER.md  PARCOURS-UTILISATEUR.md
│  ├─ adr/                      Décisions d'architecture, une page chacune
│  ├─ securite/                 Analyse RGPD, matrice de permissions (Phases 1 et 7)
│  └─ utilisateur/              LISEZMOI parent, guide Firebase puis guide famille
│
└─ .github/
   ├─ workflows/                ci.yml  deploy.yml  (db.yml à la Phase 1)
   ├─ ISSUE_TEMPLATE/           bug.yml  fonctionnalite.yml  defaut-donnees.yml
   ├─ PULL_REQUEST_TEMPLATE.md
   └─ dependabot.yml
```

### Règle d'architecture à faire respecter par ESLint
- `src/core/**` : interdiction d'utiliser `document`, `window`, `localStorage`, `fetch` et d'importer depuis `ui/`, `state/` ou `sync/`.
- `src/ui/**` : interdiction d'importer depuis `sync/` directement (elle passe par `state/`).
- Un module de `features/` n'importe pas un autre module de `features/`.

---

## 4. Où atterrit chaque phase de la feuille de route

| Phase | Dossiers touchés | Nouveaux fichiers principaux |
|---|---|---|
| 0 Cadrage | `docs/`, `tests/`, `.github/`, `scripts/` | Audit, tests de caractérisation, CI |
| 1 Socle Supabase | `supabase/`, `.github/workflows/db.yml` | Migrations, politiques RLS, tests pgTAP |
| 2 Comptes et familles | `src/features/compte`, `src/features/famille`, `src/sync/supabase`, `supabase/migrations` | Inscription, invitations, rôles |
| 3 Migration | `src/state/migrations.js`, `scripts/`, `tests/fixtures` | Export normalisé, script de migration, rapport d'anomalies |
| 4 Synchronisation | `src/sync/supabase/outbox.js`, `src/state/persistence.js` (IndexedDB) | File d'attente, résolution des conflits, Realtime |
| 5 Freemium | `src/features/plans`, `supabase/migrations`, `supabase/functions` | Offres, quotas, abonnements simulés |
| 6 Communauté | `src/features/communaute`, `supabase/migrations` | Bibliothèque, signalements, défis entre familles |
| 7 Stabilisation | `tests/`, `docs/securite` | Tests RLS multi-familles, analyse RGPD |
| 8 Bêta | `docs/utilisateur`, `.github/ISSUE_TEMPLATE` | Documentation, suivi des retours |

Les nouvelles fonctionnalités (phases 2, 5 et 6) arrivent dans de **nouveaux dossiers**. Seuls `ui/` (branchement des écrans) et `state/` (migrations, stockage IndexedDB) évoluent. C'est le test de réussite de cette structure : si une phase oblige à réorganiser `core/`, le découpage est à revoir.

---

## 5. Passer au dépôt sans casser les tablettes

**Avertissement sur l'adresse.** Les données d'une tablette sont rangées dans le navigateur **sous l'adresse de l'application**. Si l'adresse change, la tablette repart d'un état vide et les données de l'ancienne adresse deviennent inaccessibles (elles existent encore, mais on ne peut plus les atteindre depuis la nouvelle).

Conséquences :
- **Choisis maintenant le nom définitif du dépôt.** L'adresse des tablettes est `https://zahrati.app/` depuis le 2026-12-27 (ADR 0006). Ne renomme ni le dépôt ni le compte tant que l'ancienne adresse sert.
- Un futur nom de domaine personnalisé changerait aussi l'origine : la migration passerait par la sauvegarde (d'où l'importance des correctifs F-03 et F-04).

**Séquence de transition :**

| Étape | Action | Effet pour les tablettes |
|---|---|---|
| 1 | Déposer les 9 fichiers actuels à la racine, étiqueter `v4.1`, activer Pages (source : branche `main`) | L'application fonctionne à l'adresse définitive |
| 2 | Ajouter l'outillage autour sans déplacer de fichier : ESLint, Prettier, tests (lot L0) | Aucun |
| 3 | Correctifs de données F-01 à F-06 sur le fichier actuel (lot L1) | Comportement corrigé, même adresse |
| 4 | Introduire `src/` et Vite (début de L2) ; **basculer la source de Pages sur « GitHub Actions »** | Même adresse ; la page publiée vient de `dist/` |
| 5 | Poursuivre le découpage module par module | Aucun changement visible |

À l'étape 4, le service worker doit être versionné avec soin pour que les tablettes récupèrent la nouvelle version (bandeau de mise à jour, lot L6).

---

## 6. Environnements et configuration

| | Développement | Version d'essai | Production |
|---|---|---|---|
| Branche | branches de travail | `dev` | `main` |
| Où | sur l'ordinateur : `npm run dev` | Cloudflare Pages : `https://dev.holidaysapp-dev.pages.dev` | Cloudflare Pages : `https://zahrati.app/` |
| Projet Supabase | celui de **test** | celui de **test** | celui de **production** |
| Construction | sans réglage | `PROJET_SUPABASE=test` (`deploy-dev.yml`) | `PROJET_SUPABASE=production` (`deploy.yml` seulement) |
| Signes visibles | aucun | bandeau « Version d'essai », non indexée | aucun |

Notes :
- **`dev` n'est publiée qu'à son adresse d'essai**, jamais sous `zahrati.app`, même dans un sous-dossier : le navigateur range les données par adresse de site, donc une version d'essai y lirait et modifierait les données des vraies tablettes.
- L'adresse d'essai est **publique** pour qui la connaît : n'y saisir que des prénoms inventés. L'accès peut être limité dans Cloudflare (projet > « Settings » > « General » > « Enable access policy »).
- Les chemins sont relatifs (`base: './'`) : la même construction marche à la racine de `zahrati.app` et sous `/HolidaysApp/`, l'ancienne adresse (ADR 0006).
- La production demande **deux** conditions : une construction faite avec `PROJET_SUPABASE=production` et l'adresse publiée (`projetPour`, dans `src/sync/supabase/projets.js`). Dans tous les autres cas, l'application parle au projet de test. Les adresses et les clés publiques des deux projets sont dans ce fichier.
- Firebase est retiré depuis le 2026-12-26 (ADR 0005).
- Les variables d'environnement de Vite sont **visibles dans le navigateur**. On n'y met jamais de secret.

---

## 7. Intégration continue

**`ci.yml`** (à chaque *pull request* vers `dev` ou `main`, et avant chaque publication) :
1. Installation (`npm ci`), ESLint, Prettier en vérification, contrôle de parité français/arabe des textes.
2. Construction (`vite build`) et **budgets de taille** (`npm run taille`) : 360 Ko pour le noyau, 1500 Ko pour les
   images à la demande.
3. Tests Playwright : unitaires, de caractérisation, et de bout en bout contre un faux serveur.

**`deploy.yml`** (sur `main` seulement) : construction, publication sur Cloudflare Pages (`zahrati.app`), puis sur l'ancienne adresse GitHub Pages si la nouvelle répond.
**`deploy-dev.yml`** (sur `dev` seulement) : construction, puis publication de la version d'essai sur Cloudflare Pages. Sans les deux secrets ci-dessous, il échoue ; dans une copie du dépôt (fork), la publication est ignorée (« skipped »).
**`db.yml`** : base Supabase locale, application des migrations, tests pgTAP et contrôle du SQL. Il ne
regarde pas les projets en ligne.
**Dependabot** : prévu, pas en place. **Analyse des secrets** de GitHub : à vérifier dans les réglages du dépôt.

**Mettre en place la version d'essai** (une seule fois, par le propriétaire ; aucune valeur secrète ne va dans le dépôt ni dans une conversation) :

1. Cloudflare, offre gratuite : créer le projet Pages `holidaysapp-dev`, avec `main` comme branche de production. En ligne de commande : `npx wrangler pages project create holidaysapp-dev --production-branch=main`. Rien n'est envoyé depuis `main` : `dev` y est un « aperçu », à l'adresse `dev.<projet>.pages.dev`.
2. Cloudflare : créer un jeton limité à « Account > Cloudflare Pages > Edit », et noter l'identifiant du compte.
3. GitHub, « Settings » > « Secrets and variables » > « Actions » : enregistrer `CLOUDFLARE_API_TOKEN` et `CLOUDFLARE_ACCOUNT_ID`.
4. Relier une tablette depuis la version d'essai : l'adresse est autorisée par `originesPour` (`supabase/functions/relier-tablette/traiter.js`), sur le projet Supabase de **test** seulement. Si elle change, la corriger là, puis redéployer la fonction sur ce projet.

---

## 8. Conventions et backlog

### Conventions (reprises de la feuille de route)

| Élément | Convention |
|---|---|
| Branches | `feature/…`, `fix/…`, `chore/…`, `docs/…`, créées depuis `dev` ; `main` ne contient que ce qui est publié. À protéger toutes les deux dans GitHub (pull request obligatoire, CI verte) |
| Commits | Conventional Commits (`feat:`, `fix:`, `chore:`, `docs:`, `test:`, `refactor:`) |
| Pull requests | Une idée cohérente ; courtes ; vers `dev` ; fusion par « Create a merge commit » |
| Tests | Obligatoires avant fusion |
| SQL | Une migration versionnée par évolution, jamais modifiée après fusion |
| Production | Une pull request `dev` → `main` par version |

**De `dev` à `main`**

1. Chaque branche de travail part de `dev` et y revient par une pull request.
2. Pour publier une version : une pull request `dev` → `main`, CI verte, « Create a merge commit ». La fusion publie sur les tablettes. Ne pas supprimer `dev` après la fusion.
3. Correction urgente : une branche `fix/…` créée depuis `main`, une pull request vers `main`, puis `main` refusionnée dans `dev` aussitôt, sinon la version suivante perdrait la correction.
4. Dates : une version avant le 25 janvier 2027, une avant le 1er février. À partir du 8 février et jusqu'à la fin des vacances de février, `main` ne reçoit que des corrections de bugs.
5. L'ouverture du suivi à distance sur les tablettes (`suiviOuvert`, adresse publiée ; la version d'essai l'affiche déjà) n'entre dans `dev` que lorsque la base de production est prête (étapes 1 à 3 de `MISE-EN-PRODUCTION.md`) : sinon elle partirait avec la version suivante.

**Modèle de pull request** (cases à cocher) : tests ajoutés ou mis à jour ; textes français **et** arabe ; aucun secret ni donnée réelle ; documentation mise à jour ; comportement visible décrit ; capture d'écran pour toute modification d'interface.

### Étiquettes
`epic` · `phase:0` … `phase:8` · `type:bug` `type:feature` `type:refactor` `type:docs` · `prio:P0` `prio:P1` `prio:P2` · `zone:core` `zone:state` `zone:sync` `zone:ui` `zone:db` `zone:ci`

### Jalons GitHub (ceux de la feuille de route)
Backend sécurisé · Famille opérationnelle · Migration validée · Synchronisation validée · Produit commercialisable · Ouverture publique. Un jalon intermédiaire s'ajoute : **Socle de qualité** (fin des lots L0 à L3).

### Epics
Les 9 de la feuille de route : EPIC-01 Architecture et qualité de code · EPIC-02 Backend Supabase · EPIC-03 Authentification et famille · EPIC-04 Migration des données · EPIC-05 Synchronisation offline-first · EPIC-06 Freemium et facturation · EPIC-07 Communauté · EPIC-08 Sécurité et conformité · EPIC-09 Déploiement et exploitation.

### Issues initiales (EPIC-01, EPIC-08 et EPIC-09)

| Réf. | Titre | Prio | Lot | Epic |
|---|---|---|---|---|
| PH0-01 | Tests de caractérisation : étoiles, badges, plan, défis, sur 3 jeux de données | P0 | L0 | 01 |
| PH0-02 | Convertir les scripts Playwright en tests de bout en bout avec assertions | P0 | L0 | 01 |
| PH0-03 | ESLint, Prettier, EditorConfig ; règle d'architecture sur `core/` | P1 | L0 | 01 |
| PH0-04 | Intégration continue : lint, tests, construction, budget de taille | P1 | L0 | 09 |
| PH0-05 | Déploiement GitHub Pages sur l'adresse définitive | P0 | L0 | 09 |
| PH0-06 | F-01 Remonter les erreurs d'écriture et de lecture du stockage | P0 | L1 | 01 |
| PH0-07 | F-02 Conserver un JSON illisible au lieu de l'écraser | P0 | L1 | 08 |
| PH0-08 | F-03 Sauvegarde automatique avant toute restauration | P0 | L1 | 08 |
| PH0-09 | F-04 Sauvegarde sans PIN ni clé de famille ; régénérer les identifiants à la restauration | P0 | L1 | 08 |
| PH0-10 | F-05 Service worker : ne supprimer que les caches `mes-vacances-` | P0 | L1 | 09 |
| PH0-11 | F-06 « Tout effacer » retire aussi les enfants de la base en ligne | P1 | L1 | 01 |
| PH0-12 | F-07 Dates de vacances en configuration | P1 | L1 | 01 |
| PH0-13 | F-09 Générer les clés sans repli sur `Math.random` | P2 | L1 | 08 |
| PH0-14 | Découpage : encodeur QR et données statiques | P2 | L2 | 01 |
| PH0-15 | Découpage : dates, identifiants, schéma, stockage, sauvegarde | P2 | L2 | 01 |
| PH0-16 | Découpage : `core/` (règles) | P1 | L2-L3 | 01 |
| PH0-17 | Découpage : vues, composants, actions, événements | P2 | L2 | 01 |
| PH0-18 | Supprimer l'état global `st` et `withKid` | P1 | L3 | 01 |
| PH0-19 | Séparer règle et libellé dans les badges et le bilan | P1 | L3 | 01 |
| PH0-20 | Normalisation commune avec rapport d'anomalies | P1 | L4 | 01 |
| PH0-21 | Aides `safely()` et fabrique de fenêtres de confirmation | P2 | L4 | 01 |
| PH0-22 | Registre d'événements d'étoiles, égal à `stars()` sur les jeux de test | P1 | L5 | 04 |
| PH0-23 | Écran Défis : un calcul par enfant et par affichage ; bandeau de mise à jour | P2 | L6 | 05 |
| PH0-24 | Nettoyage : variables inutilisées, classes CSS mortes, couleurs en dur | P2 | L7 | 01 |
| PH0-25 | Script d'anonymisation d'une sauvegarde | P1 | L0 | 08 |
| PH0-26 | Cadrage RGPD : données de mineurs, nature religieuse, consentement parental | P1 | — | 08 |
| PH0-27 | Rédiger `MODELE-DE-DONNEES.md` et `REGLES-METIER.md` | P1 | L0 | 01 |
| PH0-28 | Décisions d'architecture initiales (ADR 0001 outillage, 0002 hébergement, 0003 Firebase provisoire) | P2 | L0 | 01 |

Ces issues seront créées dans le dépôt dès que j'y aurai accès ; sinon la table suffit pour les créer à la main.

---

## 9. Décisions à valider

| # | Question | Ma recommandation | Alternative |
|---|---|---|---|
| 1 | Introduire un outil de construction (Vite) ? | **Oui**, dès le début de L2 | Rester sans construction jusqu'à la Phase 1 |
| 2 | TypeScript ? | **Progressif** : `core`, `state`, `sync` en `.ts`, l'interface en `.js` | JSDoc avec vérification de types, puis TypeScript plus tard |
| 3 | Dépôt public ? | **Oui**, sans donnée ni secret (nécessaire pour Pages gratuit) | Dépôt privé + hébergement Netlify, Cloudflare Pages ou Firebase Hosting |
| 4 | **Licence** | **À trancher avant de passer en public.** Sans licence, le code reste protégé par défaut (on peut le consulter et le dupliquer sur GitHub, pas le réutiliser) ; avec une licence permissive (MIT), n'importe qui peut le reprendre, y compris pour un service concurrent. Si le freemium de la Phase 5 reste un projet, évite MIT par défaut | Licence « tous droits réservés » explicite, ou licence non commerciale |
| 5 | Un dépôt ou deux ? | **Un seul** : application et `supabase/` ensemble | Un dépôt séparé pour le backend |
| 6 | Nom du dépôt | **À figer avant d'installer sur les tablettes** (§5) | — |
| 7 | Staging en sous-dossier de Pages | **Oui** | Second dépôt de staging |

---

## 10. Ordre de travail proposé

1. Tu valides (ou corriges) les décisions du §9, surtout 3, 4 et 6.
2. **Étape 1 de la transition (§5)** : les fichiers actuels sont déposés dans le dépôt et Pages est activé. Les tablettes peuvent alors s'installer.
3. Lot **L0** (tests et outillage), puis **L1** (correctifs de données) : ce sont les deux lots qui conditionnent la Phase 1.
4. Lots L2 à L7, en parallèle de la Phase 1 si tu le souhaites : le dossier `supabase/` est indépendant du découpage du code.
