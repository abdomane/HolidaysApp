# Mes vacances (HolidaysApp)

Application web installable (PWA) de suivi du programme de vacances d'enfants (CM1) : mémorisation d'une sourate, révision du Juz Amma, anglais, lecture d'histoires en arabe. Étoiles, récompenses, badges, malus, défis entre enfants, interface française et arabe (RTL). Usage prévu : la famille du propriétaire (enfants, neveux, nièces), avec la possibilité de grandir ensuite.

**Lis d'abord** `docs/PHASE-0-AUDIT.md` (état du code, défauts F-01 à F-11, plan en lots L0 à L7) puis `docs/ORGANISATION-DU-REPO.md` (arborescence cible, CI, environnements, backlog). Ce fichier n'en est qu'un résumé : en cas de doute, les deux documents font foi.

## Langue et ton

- Le propriétaire écrit en français et se fait appeler « tu ». Réponds en français, avec « tu ».
- Textes de l'application : **« tu »** pour ce que lit l'enfant, **« vous »** pour l'espace parent.
- Chaque texte visible est une paire `L('français', 'arabe')`. Ne crée jamais un texte avec une seule langue. Les accords féminin/masculin passent par `G(f, m)`, les nombres par `N` et `pl`.

## État actuel (v4, découpée en modules au lot L2)

JavaScript sans framework, construit par Vite. `index.html` : la structure des écrans seulement.

| Dossier de `src/` | Contenu |
|---|---|
| `main.js` | Démarrage, et accès aux règles pour les tests |
| `core/` | Règles métier pures : dates, identifiants, planning, plans de vacances, étoiles, badges, classement, défis, malus, pièces d'or, missions, normalisation commune (`shape`). L'enfant est passé en paramètre ; ni DOM, ni état, ni langue (vérifié par le lint) |
| `data/` | Sourates, Juz, thèmes, icônes, valeurs par défaut, dates des vacances |
| `i18n/` | `L`, `G`, `N`, dates affichées, textes fixes |
| `state/` | Schéma, stockage, texte de sauvegarde, enfant affiché, état de l'écran |
| `regles/` | Liens entre `core/` et l'état de la tablette (malus de la famille, classement), et libellés de l'enfant affiché |
| `sync/firebase/` | Synchronisation provisoire |
| `ui/` | Écrans (`views/`), fenêtres (`components/`), actions, événements, `styles/` |
| `vendor/`, `sw.js` | Encodeur QR, modèle du service worker |

`public/` : manifeste, polices, icônes. Les variables d'état réaffectées depuis un autre module passent par un
accesseur (`setStore`, `setSt`, `setBadData`).

- État global : `store` (tout le stockage), `st` (enfant affiché, lu seulement par les écrans et les libellés, jamais par `core/`), `ui`, `SY` (synchronisation). `withKid` n'existe plus : les calculs reçoivent l'enfant en paramètre.
- Stockage : `localStorage`, clé `mesVacances.v2` (ancienne `mesVacances.v1`, migrée) ; le format interne est la version 3 (`store.v`) : un enfant a son plan affiché (`s`, `d`, `rec`, `old`) et ses autres plans dans `pl`.
- Interface : routage par `#hash`, 6 écrans, fenêtres via `openSheet`, actions via `data-act` + table `ACT` (127 actions, dont les paires « demander / `-ok` » fabriquées par `confirmee`). Toute valeur saisie passe par `esc()` avant `innerHTML`.
- Espace parent : six rubriques (Enfants et famille, Plans et programme, Récompenses, Malus et défis, Bilan, Réglages et sauvegarde) dans un menu vertical ; une seule rubrique est affichée à la fois (`ui.pr`). Sur petit écran le menu est la page d'accueil, avec un bouton « Toutes les rubriques » ; sur grand écran il reste à côté du contenu.
- Plans de vacances : l'espace parent (carte « Plans de vacances ») crée, affiche et retire des plans ; deux plans d'un même enfant ne se croisent pas (≤ 12). Un plan terminé se relit sans se modifier. Le parent ouvre le plan qu'il veut modifier (même futur) ; en quittant l'espace parent, l'enfant revoit le plan du jour. Les dates et les histoires par jour se règlent dans la carte des plans. Un plan se renomme (nom français `s.t` et arabe `s.ta`, même terminé) ; la fenêtre de création peut créer le même plan pour plusieurs enfants : tout est vérifié avant de créer, un refus pour un enfant annule tout et nomme l'enfant. Une tâche libre peut être rattachée à une langue (`lg`) avec un temps passé par jour (`m`).
- Espace parent protégé par un PIN et une porte de calcul mental. Le PIN est en clair dans les données (F-10).
- Mise à jour : quand une nouvelle version prend le relais, un bandeau « Recharger / Plus tard » s'affiche (jamais de rechargement automatique). L'espace parent indique la version (commit publié, `__VERSION__`). Une tablette laissée ouverte vérifie toutes les 30 min et à chaque retour.
- Synchronisation **provisoire** : Firebase Realtime Database en REST (`familles/<clé>/{info, enfants/<gid>, defis/<id>, malus/<gid>/<id>}`), règles proposées dans `FB_RULES`, sondage toutes les 60 s, envoi 4 s après chaque `save()`. Elle sera remplacée par Supabase (Phase 4).

## Règles métier à ne jamais modifier sans accord explicite

Les « tests de caractérisation » du lot L0 existent pour figer ces règles avant tout découpage. Si tu penses qu'une règle est fausse, **signale-le et demande** : ne la corrige pas en silence.

- **Étoiles gagnées** = missions faites (+1 chacune, **sur la liste de tâches du jour** seulement) + 2 par journée complète + récitations + bonus + somme des prix de défis + pièces d'or converties ÷ 4. Récitation en cours : 10 étoiles le premier jour, puis 2 par jour suivant du plan, sans l'étoile de la mission « mémorisation » de ces jours (1 jour = 10, 2 jours = 12, 3 jours = 14) ; chaque ancienne récitation vaut 10.
- **Pièces d'or** : gagnées par les bonnes actions que le parent valide, et par les missions faites **hors de la liste du jour** (1 pièce par mission par défaut, 0 à 10 réglable par tâche dans `s.pcm` ; calculées, pas enregistrées). Bonnes actions : (1 à 20 pièces chacune, ≤ 12 actions au catalogue, ≤ 5 déclarations par jour, ≤ 10 en attente). Elles sont à l'enfant, pas à un plan. L'enfant demande de convertir des blocs de 4 pièces contre 1 étoile ; les pièces demandées sont réservées jusqu'à la réponse du parent. Jamais plus de pièces converties que de pièces gagnées. Pas de classement, de malus ni de défi sur les pièces. Locales à la tablette (non synchronisées) pour l'instant.
- **Habitudes du jour** (`src/core/habitudes.js`, catalogue `k.ha`, ≤ 8, 4 au départ : lit, dents, eau, lecture) : l'enfant coche, une fois par jour et seulement aujourd'hui ; le parent valide (une par une ou « tout valider ») ; chaque habitude validée rapporte les pièces d'or de son catalogue (1 à 20, 1 par défaut). Elles passent par `ba` : cochée, elle attend dans `ba.req` avec `h` (habitude) et `jr` (jour), validée elle devient une ligne de `ba.got`. Elles ne comptent pas dans les limites des bonnes actions libres (5 par jour, 10 en attente). Rien n'est gagné avant la validation. `ba.got` garde les 3000 dernières lignes (était 500).
- **Étoiles disponibles** = max(0, gagnées − dépensées (récompenses obtenues) − réservées (demandes en attente) − malus). **Dette** = ce que les malus retirent au-delà : max(0, malus − max(0, gagnées − dépensées − réservées)). Les malus étant soustraits du cumul des étoiles gagnées, la dette se rembourse toute seule avec les étoiles gagnées ensuite, et s'efface si le parent supprime le malus. Affichée « dette de N étoiles ».
- **Malus** : valeur `v`, ou `floor(v/2)` si le malus est marqué « racheté ».
- **Classement équitable** : réussi / requis, de d1 à min(d2, aujourd'hui). **Défi d'équipe** réussi si le total de journées complètes atteint `o`, le bonus `b` va aux participants. Les prix sont idempotents (`prix.some(id)`).
- 13 badges de plan, plus des badges cumulés sur tous les plans : sourates mémorisées (3, 5, 10 sourates entières), sourates révisées (20, 37, 80 distinctes), heures par langue (2, 5, 10, 20 h ; anglais, français, arabe), visibles si l'enfant a l'activité. Étoiles, récompenses, bonus et badges se cumulent d'un plan à l'autre. Limites : 8 enfants, programme ≤ 62 jours, ≤ 10 tâches (`MAXT`), ≤ 60 versets (`MAXV`), défi ≤ 8 participants, malus de 1 à 50. Identifiants : `/^[A-Za-z0-9]{4,40}$/`.
- Clé de famille : 20 à 40 caractères alphanumériques (24 générés). Adresse de base : seulement `https://…firebaseio.com`, `https://…firebasedatabase.app`, ou `http://127.0.0.1` depuis une page locale (`okUrl`).

## Défauts de l'audit

F-01 à F-07, F-09 et F-11 sont corrigés, avec un test chacun dans `tests/e2e/` (F-11 : bandeau « nouvelle version », voir `src/ui/mise-a-jour.js`). Restent :

| Réf. | Défaut | Quand |
|---|---|---|
| F-08, F-10 | Pas d'identité de parent ; code parent en clair | Phase 2 |

Données locales : `mesVacances.v2`, plus trois copies de secours, `mesVacances.illisible.<horodatage>`,
`mesVacances.avantRestauration` et `mesVacances.avantPlans` (données d'avant la version 3), effacées par « Tout effacer ».

## Plan de travail (ordre à respecter)

1. **L0** Filet de sécurité : vrais tests avec assertions (étoiles, badges, plan, défis sur 3 jeux de données), ESLint + Prettier, CI. Les scripts exploratoires de `tests/legacy/` servent de base, mais n'ont pas d'assertions.
2. **L1** Correctifs de données F-01 à F-07 et F-09, sur le fichier actuel.
3. **L2** Découpage en modules (voir l'arborescence de `docs/ORGANISATION-DU-REPO.md`), sans changer le comportement. 4. **L3** Suppression de l'état global `st`. 5. **L4** Factorisation ciblée. 6. **L5** Registre d'événements d'étoiles. 7. **L6** Optimisation légère. 8. **L7** Nettoyage. Faits et publiés : L0 à L4 et L7 ; restent L5 puis L6, reportés après le Ramadan.
**Où on en est (2026-12-22, main = beecb9d, PR 1 à 22, CI verte).** Publiés sur les tablettes : L0 à L3, le bandeau de mise à jour (F-11, une partie de L6),
les plans de vacances multiples (données v3), les badges cumulés, les pièces d'or avec les bonnes actions et la
conversion 4 contre 1 (PR 11), l'espace parent en six rubriques et le compteur de pièces en haut (PR 12), l'écran
Résultats en trois colonnes, les noms français/arabe avec traduction proposée (PR 13), et la « PR D » (PR 14) : mission
hors de la liste du jour = pièces d'or (réglable par tâche), récitation 10 puis 2 par jour suivant, dette de malus
affichée (seule valeur figée changée : enCours, étoiles gagnées 59 → 57).
Publiés ensuite : PR 15, renommer un plan (nom français et arabe, même plan terminé) et créer le même plan pour
plusieurs enfants d'un coup (un plan indépendant par enfant) ; PR 16, **L4 terminé** : le lint n'a plus aucun
avertissement et ses règles sont des erreurs ; `safely(fn, repli)` et `safelyAsync` (`src/core/outils.js`) remplacent
les `catch` vides ; `confirmee(nom, decrire, fait)` (`src/ui/actions.js`) fabrique les paires « demander / `-ok` » ;
`shape(nom, {champ: règle})` (`src/core/normaliser.js`) remplace les normalisations écrites à la main de
`src/state/schema.js` et produit un **rapport d'anomalies** (`avecRapport`) : chaque valeur corrigée à la lecture est
signalée dans la console au démarrage et comptée dans le message de restauration d'une sauvegarde. Deux défauts
trouvés et corrigés au passage : le catalogue de bonnes actions de départ (identifiants `b1` à `b3`) disparaissait au
rechargement, et des enfants illisibles (`kids: [null]`) faisaient planter le démarrage ; PR 17, **L7 terminé**
(`teamTotal`, icône `link`, classe `.dfe`, exports inutiles supprimés ; les 12 autres classes « sans référence » sont
fabriquées par le code et restent ; deux couleurs en dur remplacées par leur variable).
Publiés ensuite (refonte illustrée) : PR 18, refonte visuelle côté enfants ; PR 19, habitudes du jour validées par le
parent (voir « Règles métier ») ; PR 20, images en pâte à modeler, carte « à faire maintenant », niveau et série ;
PR 21, images à la demande (cache séparé, repli en émoji), script `scripts/images.mjs` et les deux budgets de poids.
PR 22 : configuration d’agents (confirmation avant d’écrire sur GitHub, `/point-etat`).
Restes : monter les actions GitHub (avertissement Node 20, `checkout@v4`, `setup-node@v4`, `upload-pages-artifact@v3`).
**Prochaine étape : suivi parent sur Supabase, avant le Ramadan** (plan du 2026-12-22) : livraison 1, le parent
**voit** à distance (go/no-go le 25 janvier 2027) ; livraison 2, il **valide** à distance (go/no-go le 1er février).
Gel des publications du 8 février à la fin des vacances de février : corrections de bugs seulement. L5 (journal des
étoiles) est reporté après le Ramadan. Avant d’ouvrir les comptes : `docs/securite/rgpd-note-courte.md`. Les textes
arabes neufs se relisent dans `docs/traductions-a-relire.md`.
- Les phases 1 à 8 de la feuille de route (Supabase, comptes, migration, synchronisation, freemium, communauté, sécurité, bêta) viennent ensuite. Chaque étape doit rester déployable.

## Façon de travailler

- Une branche et une pull request par lot ou par correctif : `feature/…`, `fix/…`, `chore/…`, `docs/…`. Commits au format Conventional Commits (`feat:`, `fix:`, `refactor:`, `test:`, `docs:`, `chore:`).
- **Ne pousse rien et ne fusionne rien sans que le propriétaire l'ait demandé.**
- Avant de modifier du code existant : lance les tests, et ajoute un test qui échoue pour chaque défaut corrigé.
- Le nom du cache du service worker est calculé à la construction (`scripts/service-worker.mjs`) : rien à
  incrémenter. Les fichiers copiés tels quels sont dans `public/`, le modèle du service worker dans `src/sw.js`.
- Pas de framework d'interface. Surveille le poids, en deux budgets contrôlés par `npm run taille` : le **noyau** (fichiers téléchargés à l'installation du service worker, gzip) ≤ 340 Ko, et les **images à la demande** (dossier `img/` de la construction) ≤ 1500 Ko, avec **30 Ko au plus par image WebP**. Les images en pâte à modeler sont dans `src/assets/illustrations/` (noyau, précachées : à réserver à ce qui doit être beau dès le premier lancement) ou `src/assets/a-la-demande/` (chargées à la première vue, gardées dans le cache `mes-vacances-img`, qui survit aux versions car leur nom contient leur empreinte ; sans connexion et jamais vues, un émoji les remplace, voir `repli()`). Pour en ajouter : `node scripts/images.mjs <image ou dossier> [--noyau | --demande] [--taille 288]` (coupe, met au carré, réduit, WebP) ; les originaux de 2000 px ne vont pas dans le dépôt. Les autres illustrations sont des `<symbol>` SVG du sprite `src/ui/components/illustrations.js` ; tout s'affiche avec `ill('nom')`. La carte « à faire maintenant », la série de jours et le niveau (`src/core/progression.js`) sont de l'affichage seulement, sans effet sur les étoiles ni les pièces.
- **La majorité des utilisateurs lit l'arabe** : tout écran ou texte nouveau se relit en français ET en arabe (capture à
  390 px de large, de droite à gauche) et reçoit un test en arabe, avant de pousser. Les traductions neuves sont à
  faire relire par un arabophone.
- Le propriétaire crée lui-même les pull requests (dans le navigateur) et les fusionne en « Create a merge commit ».
  Attends que la CI soit verte avant de dire que c'est bon à fusionner.
- **GitHub : un chemin par usage.** Lecture (CI, état des PR) : l'API publique, sans identifiant, par exemple
  `curl https://api.github.com/repos/abdomane/HolidaysApp/actions/runs`. Écriture (`git push`, et `gh pr create` ou
  `gh pr merge` seulement si le propriétaire le demande) : `gh`, après son accord explicite à chaque fois ; le hook
  `.claude/hooks/confirmer-github.mjs` redemande confirmation. Le MCP `github` ne sert qu'en secours quand `gh`
  est indisponible, avec la même règle d'accord.
- Tests : pendant le travail, ne lance que les fichiers concernés (`npx playwright test tests/e2e/<fichier>`) ; la
  suite complète (`npm run verifier`, environ 2 minutes, 7 si des tests échouent) une seule fois avant de committer.
  Les tests de l'espace parent ouvrent la rubrique voulue avec `espaceParent(page, 'rubrique')` ou `rubrique(page, id)`.
- Édition de plusieurs fichiers : écris un script Python dans le dossier temporaire de la session avec l'outil
  d'écriture, avec une fonction `edit(chemin, [(ancien, nouveau)])` qui vérifie que chaque texte est unique ; ne passe
  pas par des commandes `heredoc` contenant du code de suppression (le contrôle de sécurité les refuse).
- Reste lisible : pas de ligne de plus de 120 caractères dans le code nouveau (quelques gabarits HTML repris de l'ancien fichier les dépassent encore : à reprendre si on les touche).

## Confidentialité et sécurité (le dépôt sera public)

- **Aucune donnée réelle** dans le dépôt : ni prénoms d'enfants, ni sauvegarde exportée, ni capture d'écran montrant une clé de famille ou une adresse de base.
- Aucun secret : ni mot de passe, ni jeton, ni clé `service_role`. Les clés « anon » de Supabase sont publiques par conception, rien d'autre ne l'est.
- Les jeux de test sont **fabriqués** (voir `tests/legacy/test6.py` pour des constructeurs de données).
- Le PIN parent d'une tablette permet de créer des malus ou des défis pour tous les enfants de la famille : c'est connu, à traiter avec les comptes (Phase 2).
- Le lien d'invitation et la clé de famille ne doivent aller que vers les appareils du parent.
- Les enfants sont mineurs et les données ont un caractère religieux : le cadrage RGPD (issue PH0-26) est à faire avant toute ouverture au-delà de la famille.

## Lancer l'application et les tests aujourd'hui

- `npm run dev` pour développer, `npm run build` puis `node scripts/serveur.mjs` pour servir `dist/`,
  `npm run verifier` avant tout commit. Le service worker ne fonctionne que sur `https://` ou `127.0.0.1`.
- La publication est faite par `.github/workflows/deploy.yml`, après les tests.
- Tests exploratoires (`tests/legacy/`) : Python avec Playwright, OpenCV, NumPy et zxing-cpp (à vérifier au premier lancement). Ils supposent l'application servie sur le port 8765 et le faux Firebase `tests/legacy/fakefb.py` sur le port 8766 (`python3 fakefb.py 8766`). Ils contiennent des chemins en dur (`/home/claude/...`) à adapter. Voir `tests/legacy/LISEZMOI.md`.

## Décisions encore ouvertes (demande avant de trancher)

1. Dépôt public (nécessaire pour GitHub Pages gratuit) ou hébergement différent. Licence à choisir avant la mise en public.
2. **Nom définitif du dépôt** : l'adresse `https://abdomane.github.io/HolidaysApp/` sera celle des tablettes, et les données locales sont rattachées à l'adresse. Ne la change pas ensuite.
3. Outil de construction (Vite recommandé) et TypeScript progressif pour `core/`, `state/`, `sync/`.
4. ~~Excédent de malus~~ : tranché, il devient une dette (codée dans la PR D).
5. Hébergement : état de GitHub Pages à confirmer auprès du propriétaire (le dépôt était privé la dernière fois).
