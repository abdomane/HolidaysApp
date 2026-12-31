# Mes vacances — Phase 0 : audit du code actuel

> **Document historique.** Photographie du 20 décembre 2026, avant le découpage en modules, Vite et Supabase. Ses
> mesures, ses défauts et son plan ne décrivent plus l'application. État actuel : [CLAUDE.md](../CLAUDE.md), [modèle
> de données](MODELE-DE-DONNEES.md), [règles métier](REGLES-METIER.md) et [décisions](adr/).

Date : 20 décembre 2026
Version auditée : `index.html` 2 115 lignes (236 Ko), `sw.js` cache `mes-vacances-v5`, application « v4.1 » (programme, récompenses, plusieurs enfants, arabe, tâches libres, malus, compétitions, famille connectée Firebase).

Ce document remplace `PHASE-0-AUDIT-MES-VACANCES.md`, écrit sur une version antérieure (1 372 lignes, cache `v1`, sans famille connectée). Il ajoute ce que la feuille de route demande en Phase 0 (parcours, environnements, jeux de test) et ce que tu as demandé en plus : un plan de **factorisation, d'optimisation et de nettoyage**, et l'organisation du dépôt (voir `ORGANISATION-DU-REPO.md`).

---

## 1. Résumé

**Le code est plus sain que sa taille ne le laisse craindre.**
- 0 bloc dupliqué à l'identique (jscpd, seuil 35 jetons).
- ESLint : 0 erreur, 12 avertissements (10 blocs `catch` vides, 2 variables inutilisées).
- Les 639 appels de traduction `L(français, arabe)` ont tous leurs deux textes.
- Aucune injection HTML sur 9 champs testés avec du HTML hostile (voir §10).
- Cas le plus chargé que j'aie testé (8 enfants, 61 jours chacun, 8 défis) : changement d'onglet en 77 à 103 ms, 6 Mo de mémoire JavaScript.

**Ce qui bloque les phases 1 à 4, ce n'est pas la qualité du code, c'est sa structure.**
1. Un état global mutable : le profil courant `st` est lu 216 fois et remplacé temporairement pour calculer les autres enfants. Les règles métier ne peuvent donc pas être testées ni déplacées sur un serveur sans réécriture.
2. Les règles métier sont mêlées à l'affichage (les badges, par exemple, calculent leur seuil et fabriquent leur libellé français/arabe dans la même fonction).
3. Les étoiles sont **recalculées** à chaque affichage à partir des journées. Il n'existe pas de registre d'événements, alors que la Phase 3 (migration sans double attribution) et la Phase 4 (synchronisation idempotente) en ont besoin.

**Cinq défauts de données à corriger avant toute migration** (F-01 à F-05, §12). Le plus important, F-04, vient de la version 4 : **une sauvegarde exportée contient le code PIN, la clé de famille Firebase et les identifiants des enfants**. Je l'ai introduit en rangeant la configuration de synchronisation dans le même objet que le reste. Il est vérifié par test.

**Pour ta demande « factorisation, optimisation, nettoyage » :**

| Axe | Gain attendu | Ce que disent les mesures |
|---|---|---|
| Factorisation | **Élevé** : découpage en modules, suppression de l'état global, normalisateurs communs | Le problème est structurel, pas de la duplication de lignes |
| Optimisation | **Faible** | Les temps sont déjà bons ; la minification ne gagne que 5 Ko compressés ; les polices pèsent à peine plus en base64 qu'en fichiers |
| Nettoyage | **Faible, rapide** | 2 variables inutilisées, 10 `catch` vides dont 1 seul pose problème, 13 classes CSS à vérifier |

Le plan est au §13. Il commence par un filet de sécurité (tests de caractérisation) : sans lui, on ne peut pas prouver qu'un découpage ne change aucune règle.

---

## 2. Méthode et limites

**Outils** : parseur JavaScript `acorn` (inventaire des fonctions), ESLint 8, jscpd, esbuild (mesure de minification seulement), Playwright avec Chrome (comportement, injection HTML, performance). Les commandes sont en annexe A.

**Ce qui n'est pas couvert :**
- Aucune donnée réelle : je n'ai pas reçu d'export JSON (voir §16).
- La synchronisation a été testée contre un faux serveur Firebase. Ta création de famille sur ta vraie base a fonctionné ; les échanges entre plusieurs tablettes réelles n'ont pas encore été vérifiés.
- Pas de test sur une tablette Family Link ni sur iOS.
- Le test d'injection HTML couvre les vues principales et l'espace parent, pas toutes les fenêtres (feuilles).

---

## 3. Écarts avec l'audit précédent

| Point | Audit précédent | Constat actuel |
|---|---|---|
| Taille | 1 372 lignes, ~127 Ko | 2 115 lignes, 236 Ko |
| Cache du service worker | `mes-vacances-v1` | `mes-vacances-v5` ; l'activation supprime toujours **tous** les autres caches de l'origine (F-05) |
| Synchronisation | « aucune » | Firebase Realtime Database via REST, provisoire (famille, défis, malus) |
| Modèle | `kids`, `pin`, `cur` | + `lang`, `fam`, `sync`, `mty`, `kid.gid`, `kid.prix`, `kid.s.tasks/cust` |
| `saveNow()` silencieux | à corriger | **confirmé** (l.885) |
| JSON illisible écrasé | risque | **confirmé par test** (F-02) |
| Copie avant restauration | absente | **toujours absente** (F-03) |
| PIN en clair | oui | oui, et **présent dans la sauvegarde exportée** (F-04) |
| Validateur de schéma | absent | 9 fonctions de normalisation tolérantes, sans rapport d'anomalies |
| Hébergement | à confirmer | GitHub Pages en cours de mise en place ; le dépôt est privé, il doit passer public |
| Dépôt | non identifié | `abdomane/HolidaysApp`, non accessible depuis ma session |

---

## 4. Cartographie du code

### 4.1 Fichiers

| Fichier | Taille | Rôle |
|---|---|---|
| `index.html` | 236 Ko (73 Ko compressés) | Page, 9 blocs CSS, tout le JavaScript |
| `fonts.css` | 121 Ko (94 Ko compressés) | 3 polices WOFF2 (Baloo Bhaijaan 2 en 2 sous-ensembles, Andika) encodées en base64 |
| `sw.js` | 1,2 Ko | Cache hors connexion |
| `manifest.json` | 0,7 Ko | Installation PWA |
| 4 icônes PNG | 64 Ko | 192, 512, masquable, Apple |
| `LISEZMOI.txt` | 5,6 Ko | Mode d'emploi parent |

### 4.2 `index.html` par zone

| Zone | Lignes | Poids |
|---|---|---|
| `<head>` + CSS de base | 1 à 32 | 1,4 Ko |
| `<body>` : HTML des 6 écrans + 8 blocs CSS intercalés | 34 à 560 | 43 Ko de HTML, 35 Ko de CSS |
| `<script>` | 561 à 2113 (1 553 lignes) | 193 Ko |

### 4.3 Le script par section

| Section | Lignes | Poids | Remarque |
|---|---|---|---|
| Espace parent | 122 | 28,1 Ko | Le plus gros écran |
| Actions (`ACT`, 92 entrées) | 188 | 24,7 Ko | Un seul objet géant |
| **Contenu** | 162 | 22,5 Ko | Mélange données (sourates, Juz, thèmes, icônes) **et encodeur QR** (91 lignes, l.667 à 757) |
| Écran Missions | 129 | 18,9 Ko | |
| Feuilles (fenêtres) | 106 | 13,9 Ko | 15 appels à `openSheet` |
| Malus, défis, famille (parent) | 59 | 13,8 Ko | Lignes très longues |
| Famille connectée (synchro) | 106 | 8,6 Ko | |
| Événements | 83 | 6,8 Ko | |
| État, normalisation, stockage | 115 | 10,4 Ko | |
| Étoiles et badges | 44 | 5,2 Ko | |
| Autres (outils, langue, dates, tâches, mémorisation, dessins, écrans Ma sourate, Jardin, Trésor et Défis, rendu, démarrage) | 439 | ≈ 40 Ko | |

### 4.4 Chiffres clés

| Mesure | Valeur |
|---|---|
| Fonctions nommées | 226 |
| Plus longue fonction | `matrix` (encodeur QR) 71 lignes ; viennent ensuite `renderParent` 64, `pH` 42, `normKid` 34, `syncNow` 34 |
| Appels `L(français, arabe)` | 639, tous à 2 arguments |
| Appels `G(féminin, masculin)` | 62 |
| `data-act` dans les gabarits | 107 |
| Affectations `innerHTML` | 18 ; les valeurs saisies sont échappées par `esc()` (157 appels), voir le test d'injection au §10 |
| Lignes de plus de 900 caractères | 10 (la plus longue : 1 402 caractères, l.635) |
| Commentaires | 39 (dont 23 titres de sections) |

---

## 5. Dépendances entre interface et métier

**État global** : `store` (139 accès), `st` = profil courant (216 accès), `ui` (état d'affichage), `SY` (synchronisation).

**Basculement du profil courant** : pour calculer les chiffres d'un autre enfant, le code remplace temporairement `st` (fonction `withKid`, utilisée par `daysOf`, et la même manipulation écrite à la main dans `start()`). Cela fonctionne, mais interdit de calculer deux enfants en parallèle et empêche de tester les règles sans simuler l'application entière.

**Classement des fonctions** (échantillon significatif) :

| Pures ou presque, extraction facile | Mêlées au DOM ou à `ui` | Mixtes à séparer |
|---|---|---|
| `int`, `okISO`, `okId`, dates (`add`, `span`) | `render*`, `openSheet`, `toast`, `confetti`, `necklace`, `flower` | `badges()` : règle + libellés FR/AR |
| `normKid`, `normDefi`, `normMal`, `normEnf`, `normStore` | `ACT` (92 actions) | `bilanText()` : règle + texte |
| `dStats`, `standings`, `ranked`, `mv`, `malusSum` | `syncNow` (réseau + rendu + toast) | `awardPrizes()` : règle + `ui.newPrize` |
| `mergeU`, `famSig` | | `stars()` : règle, mais lit `st` global |

Les fonctions de la colonne de gauche peuvent sortir telles quelles dans un module `core/`. Celles de la colonne de droite demandent une séparation avant extraction.

---

## 6. Modèle de données `mesVacances.v2` (état actuel)

Clé `localStorage` : `mesVacances.v2` (ancienne : `mesVacances.v1`, migrée au démarrage si `v2` est absent).

```
store = {
  v: 2,
  lang: 'fr' | 'ar',
  pin: '1234' | '',                       // PIN en clair, 4 chiffres
  cur: id du profil affiché,
  kids: [ ... ≤ 8 profils ... ],
  fam:  { defis, malus, enfants, dirty }, // cache de la base en ligne
  sync: { url, fam, last } | null,        // configuration Firebase de cette tablette
  mty:  [ types de malus, ≤ 12 ]
}

kid = {
  id,                                     // local : 'k1', 'k2'...
  gid,                                    // 12 caractères, identifiant partagé avec la famille
  ok,                                     // profil créé
  prix: [ {id, t, v, at} ],               // étoiles gagnées en compétition
  s: {                                    // réglages du programme
    name, g: 'f'|'m', theme,
    start, end,                           // dates 'AAAA-MM-JJ', 62 jours maximum
    per: 1..6, cdl: 0..6, goal: 1..6,
    tasks: ['h','j','l','e','a', 'c…'],   // ≤ 10 tâches, dont les tâches libres
    cust: { id: {t, ic, col, note, k} },
    types: { date: 'n' | 'r' | ... },     // type de jour (normal, repos...)
    mem: { n, a, b },                     // sourate, versets de a à b (≤ 60)
    rev: { t, auto, j, l: [n° de sourates] }
  },
  d: { 'AAAA-MM-JJ': { tk: [tâches du jour], h, j, l, e, a } },
  rec, old: [ récitations {d, at, n, a, b} ],
  bonus, seen: [ids de badges vus],
  rw: { list, req, got }                  // catalogue, demandes, obtenues
}
```

Journées : `h` = {n, at, p} (mémorisation), `j` = [n° de sourates révisées], `l` = [{t, at}] (histoires), `e` = {p, b} (pages, cahier), `a` = {k, m, n} (anglais).

**Base en ligne (Firebase, provisoire)** : `familles/<clé 24 car.>/{info, enfants/<gid>, defis/<id>, malus/<gid>/<id>}`. La structure détaillée a été donnée dans la conversation ; elle sera reprise dans `docs/MODELE-DE-DONNEES.md` à la Phase 0b.

**Dates** : toujours des dates calendaires `AAAA-MM-JJ` locales (règle déjà respectée, commentée l.613). Les horodatages (`at`, `u`) sont des millisecondes.

**Identifiants** : `rid()` utilise `crypto.getRandomValues`, avec repli sur `Math.random` si l'API manque (F-09).

---

## 7. Règles métier (référence pour les tests de caractérisation)

| Règle | Définition dans le code |
|---|---|
| Étoiles gagnées | +1 par mission faite (jour par jour, selon la liste de tâches **du jour**), +2 par journée complète, +10 par récitation validée (courante + historique), + bonus parental, + prix de compétition |
| Étoiles dépensées | Récompenses obtenues |
| Étoiles bloquées | Demandes de récompense en attente |
| Malus | Retire `v` étoiles, ou `⌊v/2⌋` si « rattrapé » ; jamais de points de compétition |
| Solde | `max(0, gagnées − dépensées − bloquées − malus)` : **le solde ne devient jamais négatif**, un malus excédentaire est perdu (choix à confirmer, voir §14) |
| Journée complète | Toutes les missions demandées ce jour-là sont faites, au moins une demandée ; les jours de repos n'en demandent aucune |
| Série | Journées complètes consécutives, jours de repos ignorés |
| Badges | 13 : première perle, mi-chemin, toutes les perles, couronne, première fleur, trois de suite, bouquet, explorateur, révision complète, petit lecteur, grand lecteur, plume d'or, English star. Filtrés selon les tâches actives |
| Classement équitable | Points = missions faites ÷ missions demandées sur la période du défi, aujourd'hui compris ; départage par journées complètes, puis prénom |
| Défi d'équipe | Réussi si le total de journées complètes ≥ objectif `o` ; chaque participant reçoit le bonus `b` |
| Prix de compétition | Attribué une seule fois par défi et par enfant (contrôle `prix.some(id)`) |
| Limites | 8 enfants, programme ≤ 62 jours, ≤ 10 tâches, ≤ 60 versets, défi ≤ 8 participants, malus 1 à 50 |

Ces règles sont exactement ce qu'il faudra figer par des tests avant de toucher au code (L0, §13).

---

## 8. Sauvegarde, restauration, migration

- **Écriture** : `save()` temporise de 200 ms, puis `saveNow()` écrit tout le store en une fois (139 Ko dans mon cas le plus chargé, très loin des quelques Mo de `localStorage`).
- **Export** : « Copier » ou « Télécharger » = `JSON.stringify(store)` complet.
- **Restauration** : collage du JSON, passage par `normStore` (ou `migrate` pour l'ancien format), puis **remplacement immédiat** du store courant.
- **Migration v1 → v2** : au démarrage, si `v2` est absente et `v1` présente.

Constats : F-01 à F-04 (§12).

---

## 9. PWA, hébergement, déploiement

- Service worker : cache des 8 fichiers à l'installation, réponse depuis le cache puis rafraîchissement en arrière-plan. Il n'est enregistré qu'en HTTPS et hors cadre de prévisualisation.
- **Aucun message de mise à jour** : une nouvelle version n'est active qu'au rechargement suivant.
- **Aperçu dans Claude** : la page y est isolée, sans service worker et **sans accès réseau externe**. La synchronisation Firebase et l'installation n'y fonctionnent donc pas, ce qui explique ton premier échec de connexion.
- **Cible** : GitHub Pages (`https://abdomane.github.io/HolidaysApp/`). Gratuit pour un dépôt public. L'origine `abdomane.github.io` est **partagée avec tous tes autres sites GitHub Pages** (F-05).

---

## 10. Sécurité et vie privée

| Sujet | Constat |
|---|---|
| Injection HTML | **Aucune exécution** : j'ai injecté `<img onerror>` et `<svg onload>` dans le prénom local, le prénom reçu du cloud, une tâche libre, une récompense, un prix, un type de malus, un malus, le titre et le prix d'un défi. Vues testées : Aujourd'hui, Ma sourate, Jardin, Trésor, Défis, Espace parent. Le texte s'affiche tel quel. Non couvert : les fenêtres (feuilles) |
| Données reçues du cloud | Normalisées avant usage (types, longueurs, identifiants) par `normDefi`, `normMal`, `normEnf` |
| Adresse Firebase | Limitée aux domaines `firebaseio.com` et `firebasedatabase.app` (`okUrl`) |
| PIN parent | 4 chiffres en clair. C'est un contrôle d'interface, pas de la sécurité. Il ne doit jamais devenir un identifiant |
| Clé de famille | Secret partagé de 24 caractères. Quiconque la possède lit et écrit toute la famille |
| Autorisations | Tout parent de toute tablette liée peut créer un malus ou un défi pour **n'importe quel** enfant (F-08) |
| Données personnelles | Prénoms et avancement des enfants, seul contenu en ligne. Données de mineurs, de nature religieuse : à traiter comme sensibles dès la Phase 2 (analyse RGPD prévue en Phase 7, à avancer) |

---

## 11. Qualité mesurée

| Indicateur | Résultat | Lecture |
|---|---|---|
| ESLint (règles de base) | 0 erreur, 12 avertissements | 10 `catch` vides, 2 variables inutilisées |
| Doublons exacts | 0 bloc ≥ 35 jetons | Pas de copier-coller |
| Duplication structurelle | 9 normalisateurs écrits à la main avec les mêmes `int`, `okISO`, `okId`, `slice` ; 15 fenêtres dont 11 confirmations `-ok` de même forme ; 24 `try`, dont 10 vides | Candidates à des aides communes |
| Code mort | `teamTotal` (l.935), variable de boucle `d` (l.1587) | Négligeable |
| CSS | 9 blocs, 36 Ko, 139 couleurs écrites en dur contre 395 `var(--…)`, 13 classes sans référence directe | Les 13 sont presque toutes construites dynamiquement (`m-h`, `t-j`, `p1`…) : à vérifier une par une |
| Textes FR/AR | 639 paires, 0 appel mal formé | Bonne discipline, à protéger par un contrôle automatique |
| Accessibilité (comptage) | 49 `aria-label`, 13 `role`, 6 `:focus-visible`, `prefers-reduced-motion` géré | Base correcte, à auditer à part |
| Tests | Aucun dans le dépôt. J'ai 11 scripts Playwright (≈ 755 lignes) qui **affichent** leurs résultats sans aucun `assert` | À transformer en vrais tests (L0) |
| Taille transférée | 225 Ko compressés avec les icônes (index 73 Ko, polices 94 Ko, icônes 58 Ko), servie ensuite par le cache | Raisonnable |
| Minification | Script 193 → 159 Ko (−17 %), compressé 62 → 57 Ko (−5 Ko) | Gain négligeable |
| Polices en base64 | 90 Ko de WOFF2 réels, 94 Ko compressés après encodage | Perte ≈ 3 Ko : aucun intérêt à les extraire pour la taille |
| Performance (8 enfants × 61 jours, 8 défis, JSON de 139 Ko) | Chargement 214 ms ; onglets 77 à 103 ms ; écran Défis 32 à 57 ms ; 6 Mo JS | Pas de problème. Seul point à surveiller : les classements sont recalculés à chaque affichage |

---

## 12. Constats priorisés

**P0 = à corriger avant toute migration de données. P1 = pendant la refonte. P2 = qualité.**

| ID | Prio | Constat | Preuve | Correction | Lot |
|---|---|---|---|---|---|
| F-01 | P0 | `saveNow()` avale les erreurs d'écriture ; `readLS()` renvoie `null` sur une erreur | Code l.883 et l.885 | Remonter l'erreur à l'écran (« sauvegarde impossible »), garder la dernière sauvegarde valide | L1 |
| F-02 | P0 | Un JSON illisible est **écrasé** dès la première saisie suivante, sans message | **Test** : valeur corrompue au chargement → profil créé → valeur remplacée | Conserver la chaîne brute sous une autre clé, proposer l'export ou la récupération | L1 |
| F-03 | P0 | La restauration remplace immédiatement les données courantes | Code `bk-load` l.1993 | Sauvegarde automatique de l'état courant avant remplacement, demande de confirmation | L1 |
| F-04 | P0 | La sauvegarde exportée contient `pin`, `sync.fam` (clé de famille) et les `gid` des enfants. Restaurée sur une autre tablette, elle la fait entrer dans la famille **et** crée deux auteurs pour le même enfant | **Test** : sauvegarde copiée contenait le PIN, la clé et le `gid`. Introduit en v4 | Exporter sans `sync`, `fam` ni PIN ; régénérer les `gid` à la restauration | L1 |
| F-05 | P0 | Le service worker supprime tous les caches de l'origine autres que le sien. Sur GitHub Pages, l'origine est partagée avec tes autres sites | Code `sw.js` l.9 à 12 | Ne supprimer que les caches commençant par `mes-vacances-` | L1 |
| F-06 | P1 | « Tout effacer » ne retire pas les enfants de la base en ligne (contrairement à « Déconnecter cette tablette ») : enfants fantômes | Lecture du code `reset-ok` (non testé) | Même nettoyage que `fam-quit-ok` | L1 |
| F-07 | P1 | Dates de vacances par défaut en dur : `HS = '2026-12-19'`, `HE = '2027-01-03'` (l.646) | Code | Passer en configuration (`data/vacances.config`) | L2 |
| F-08 | P1 | Pas d'identité de parent : tout PIN de toute tablette liée agit pour tous les enfants | Conception v4 | Résolu par les rôles de la Phase 2 | Ph. 2 |
| F-09 | P2 | `rid()` retombe sur `Math.random` si `crypto` manque, y compris pour la clé de famille | Code l.573 | Échouer plutôt que générer une clé faible | L1 |
| F-10 | P2 | PIN en clair | Code | Ne jamais le migrer comme secret ; authentification distincte (Phase 2) | Ph. 2 |
| F-11 | P2 | Aucune notification de mise à jour de l'application | Code `sw.js` | Bandeau « Nouvelle version, recharger » | L6 |
| Q-01 | P1 | État global `st` (216 accès) et `withKid` | Mesure | Passer le profil en paramètre | L3 |
| Q-02 | P1 | Règles mêlées aux libellés et au DOM | §5 | Séparer règle / présentation | L3 |
| Q-03 | P1 | Étoiles recalculées, sans registre d'événements | `stars()` l.1046 | Introduire un registre (journal) dérivable de l'état actuel | L5 |
| Q-04 | P2 | « Contenu » mélange données et encodeur QR | §4.3 | Fichiers séparés | L2 |
| Q-05 | P2 | 10 lignes de plus de 900 caractères | Mesure | Mise en forme automatique (Prettier) | L2 |
| Q-06 | P1 | Aucun test automatisé | §11 | Suite de tests | L0 |

---

## 13. Plan de factorisation, d'optimisation et de nettoyage

**Règle commune** : un lot = une ou plusieurs *pull requests* courtes ; **aucun lot ne change le comportement visible, sauf L1** (corrections de défauts) ; un lot n'est fusionné que si les tests de caractérisation (L0) et les tests de bout en bout sont verts. Taille : S = 1 PR, M = 2 à 4 PR, L = 5 PR ou plus.

### L0 — Filet de sécurité (avant tout le reste) — taille M
- Transformer mes 11 scripts Playwright en tests de bout en bout avec de vrais `assert` (création de profil, journée, récitation, récompense, malus, défi, synchro contre faux serveur, arabe).
- **Tests de caractérisation** : figer, sur 3 jeux de données, les résultats actuels de `plan`, `dayStat`, `stars`, `badges`, `totals`, `standings`. Toute extraction ultérieure doit les reproduire à l'identique. C'est le critère de sortie de la feuille de route (« reconstruire les données et les règles sans perte »).
- Ajouter ESLint et Prettier en vérification (pas encore de reformatage).
- Jeux de données : §16.

### L1 — Correctifs de données (comportement modifié, volontairement) — taille M
F-01 à F-06 et F-09, un par PR, chacun avec son test (JSON corrompu conservé, sauvegarde sans clé ni PIN, restauration avec copie préalable, cache limité à notre préfixe, nettoyage au « Tout effacer »).

### L2 — Découpage en modules, sans changement de comportement — taille L
Ordre des feuilles vers la racine, pour que chaque étape reste petite :
1. `vendor/qr.js` (encodeur QR) et `data/` (sourates, Juz, thèmes, icônes, récompenses et malus par défaut, configuration des vacances).
2. `core/dates.js`, `core/ids.js`.
3. `state/schema.js` (les 9 normalisateurs), `state/persistence.js`, `state/backup.js`.
4. `i18n/` (`L`, `G`, `N`, `pl`) ; les 639 paires restent en ligne.
5. `core/` règles métier (voir L3).
6. `ui/views/*`, `ui/components/*`, puis `ui/actions.js` et `ui/events.js`.
7. Mise en forme automatique et découpage du CSS par écran.

### L3 — Supprimer l'état global — taille L
- Faire passer le profil en paramètre : `stars(kid, plan)`, `badges(kid, plan)`, `dayStat(kid, d, plan)`, etc. Supprimer `withKid` et la bascule manuelle de `start()`.
- Séparer règle et présentation : `badges()` renvoie `{id, seuil, valeur, couleur}` ; les libellés viennent d'une table de textes.
- Le module `core/` ne doit plus toucher au DOM ni à `window` (vérifié par une règle ESLint).

### L4 — Factorisation ciblée — taille M
- Une aide de normalisation commune (`shape({champ: règle})`) qui remplace les 9 fonctions écrites à la main et produit un **rapport d'anomalies** (réponse au besoin « validateur explicite » de l'audit précédent).
- Une aide `safely(fn, repli)` qui remplace les `catch` vides légitimes et journalise en développement.
- Une fabrique de fenêtres de confirmation pour les 11 actions `-ok`.

### L5 — Registre d'événements — taille M
- Définir le journal des étoiles (`{id, enfant, type, valeur, date, source}`), **dérivé** de l'état actuel et vérifié égal à `stars()` sur les jeux de test. Cela prépare l'idempotence des Phases 3 et 4. Aucune modification de ce que voit l'utilisateur.

### L6 — Optimisation (uniquement ce que les mesures justifient) — taille S
- Calculer le plan et les statistiques de chaque enfant une seule fois par affichage de l'écran Défis (aujourd'hui : une fois par défi et par enfant).
- Bandeau de mise à jour (F-11).
- Ne **pas** extraire les polices ni viser la minification : gain mesuré insuffisant. À revoir si Vite est adopté (la minification devient alors gratuite).

### L7 — Nettoyage — taille S
- Supprimer `teamTotal` et la variable inutilisée l.1587.
- Vérifier les 13 classes CSS sans référence directe, supprimer celles qui sont réellement mortes.
- Remplacer les couleurs écrites en dur par les variables existantes lorsqu'elles correspondent.
- Garder `isFramed()` tant que l'aperçu dans Claude est utilisé ; le retirer ensuite.

### Ce que je ne recommande pas
- **Extraire les textes dans des fichiers de traduction** : les paires `L(français, arabe)` garantissent la parité à l'endroit de l'appel, et le contrôle de 639 appels bien formés est trivial à automatiser. À reconsidérer seulement si une troisième langue arrive.
- **Un framework d'interface** : le gain ne justifie pas la réécriture des 6 écrans.

---

## 14. Parcours utilisateur à valider

| # | Parcours | Qui |
|---|---|---|
| 1 | Premier lancement : langue, profil, programme, PIN | Parent |
| 2 | Journée de l'enfant : cocher les missions, saisir sourates, histoires, pages, anglais | Enfant |
| 3 | Récitation : validation par le parent (PIN) | Parent + enfant |
| 4 | Récompenses : demande de l'enfant, approbation du parent | Les deux |
| 5 | Gérer le programme : tâches, sourates, jours de repos | Parent |
| 6 | Ajouter un deuxième enfant sur la même tablette | Parent |
| 7 | Sauvegarder et restaurer | Parent |
| 8 | Famille connectée : créer, inviter une tablette, rejoindre, retirer un enfant, quitter | Parent |
| 9 | Compétition : créer un défi, suivre le classement, clôture et prix | Parent + enfants |
| 10 | Malus : donner, rattraper, supprimer | Parent |
| 11 | Installer l'application et la mettre à jour | Parent |

**Points à trancher** (impact sur les règles) : le malus excédentaire doit-il être perdu (comportement actuel) ou rester en dette ? Un enfant peut-il voir tous les malus de la famille ou seulement les siens ?

---

## 15. Environnements

| | Aujourd'hui | Cible |
|---|---|---|
| **Local** | Serveur statique (`python -m http.server`) ; faux serveur Firebase pour les tests | `npm run dev` (Vite), Supabase local (Phase 1), faux serveur conservé jusqu'à la bascule |
| **Staging** | Aucun | Déploiement de la branche `develop` sur un sous-dossier de GitHub Pages, projet Firebase puis Supabase de test |
| **Production** | Aperçu Claude (à remplacer) ; GitHub Pages en préparation | GitHub Pages, branche `main`, projet de production |

Détail dans `ORGANISATION-DU-REPO.md`.

---

## 16. Jeux de données et sauvegarde de référence

**État** : aucune donnée réelle reçue. Les données de ton enfant et des autres enfants vivent dans le navigateur de chaque tablette.

**Plan :**
1. **Jeux synthétiques**, générés par un script versionné (`tests/fixtures/generer.mjs`) : (a) enfant débutant, (b) enfant en cours avec récitation, récompenses et malus, (c) famille de 8 enfants avec défis. Ils servent aux tests de caractérisation (L0).
2. **Sauvegarde de référence réelle** : depuis l'Espace parent, « Copier la sauvegarde » sur chaque tablette. **Attention à F-04 tant que L1 n'est pas fait** : cette sauvegarde contient ton PIN et ta clé de famille. Elle ne doit pas être mise dans le dépôt, ni envoyée telle quelle.
3. **Anonymisation** : un script `scripts/anonymiser.mjs` remplacera les prénoms, supprimera `pin`, `sync`, `fam` et régénérera les `gid`. Seul le résultat pourra être versionné, et seulement si le dépôt reste de toute façon sans donnée personnelle.

---

## 17. Critères de sortie de la Phase 0

| Critère | État |
|---|---|
| Audit du code actuel | **Fait** (ce document) |
| Dépendances interface / métier | **Fait** (§5) |
| Modèle `mesVacances.v2` documenté | **Fait** (§6), à reprendre dans `MODELE-DE-DONNEES.md` |
| Sauvegarde et restauration identifiées | **Fait** (§8, F-01 à F-04) |
| Règles d'étoiles, badges, malus, défis | **Fait** (§7) |
| Parcours utilisateur | **Proposé** (§14), à valider |
| Environnements | **Proposés** (§15), à valider |
| Architecture technique cible | **Proposée** (`ORGANISATION-DU-REPO.md`), à valider |
| Sauvegarde de référence | **À faire par toi** (§16, point 2), après L1 ou avec précaution |
| Jeux de données de test | **À construire** (L0) |
| Backlog GitHub initial | **Proposé** (`ORGANISATION-DU-REPO.md`, §7) ; à créer quand j'aurai accès au dépôt |
| Reconstruire données et règles sans perte | **Critère de sortie réel** : atteint à la fin de L0 |

---

## Annexe A — Commandes de mesure

```bash
# Extraire le script
python3 -c "import re;s=open('index.html',encoding='utf8').read();open('app.js','w').write(re.search(r'<script>([\s\S]*)</script>\s*</body>',s).group(1))"
# Qualité
npx eslint --no-eslintrc -c .eslintrc.json app.js -f unix
npx jscpd app.js --min-tokens 35 --min-lines 3 --mode weak --reporters console
# Inventaire des fonctions : script acorn (parcours de l'arbre, FunctionDeclaration et const = fonction)
# Minification (mesure seulement)
npx esbuild app.js --minify --charset=utf8
```

Les trois scripts de vérification utilisés ici (injection HTML, risques F-02 et F-04, performance) restent dans ma session ; ils seront repris, avec de vrais `assert`, dans le lot L0.
