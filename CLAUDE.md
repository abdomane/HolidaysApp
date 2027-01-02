# Zahrati - Muslim Kids Routine (HolidaysApp)

Nom choisi le 2026-12-26 (avant : « Mes vacances ») : « Zahrati » sous l’icône, « زهرتي » en arabe. L’application est
à `https://zahrati.app/` depuis le 2026-12-27. Les clés de stockage `mesVacances.*` gardent l’ancien nom : les données
des tablettes en dépendent, comme de l’adresse. Ne change ni l’une ni les autres, et ne renomme pas le dépôt tant que
l’ancienne adresse (GitHub Pages) sert.

Application web installable (PWA) : les enfants (CM1) notent leurs missions et gagnent des étoiles. Mémorisation d'une
sourate, révision du Juz Amma, anglais, histoires en arabe, habitudes, récompenses, badges, malus, défis. Interface en
français et en arabe (RTL). Utilisée par la famille du propriétaire ; il vise à terme des millions d'utilisateurs, par
paliers ([ADR 0007](docs/adr/0007-architecture-par-paliers.md)).

**Lis d'abord**, selon le sujet :

- règles : la partie « Règles métier » plus bas, puis `docs/REGLES-METIER.md` ; données :
  `docs/MODELE-DE-DONNEES.md` ;
- décisions : `docs/adr/` ; base et publication : `supabase/README.md`, `docs/MISE-EN-PRODUCTION.md` ;
- sauvegarde chiffrée de la base, lancée par le propriétaire : `docs/SAUVEGARDE-DE-LA-BASE.md` ;
- branches et environnements : `docs/ORGANISATION-DU-REPO.md`, sections 6 et 8.

`docs/PHASE-0-AUDIT.md` et `docs/HISTORIQUE.md` sont des photographies du passé. Pour l'état du code, le code fait
foi.

## Langue et ton

- Le propriétaire écrit en français et se fait appeler « tu ». Réponds en français, avec « tu ».
- Textes de l'application : **« tu »** pour ce que lit l'enfant, **« vous »** pour l'espace parent.
- Chaque texte visible est une paire `L('français', 'arabe')`. Ne crée jamais un texte avec une seule langue. Les accords féminin/masculin passent par `G(f, m)`, les nombres par `N` et `pl`.

## État actuel

JavaScript sans framework, construit par Vite. `index.html` : la structure des écrans seulement.

| Dossier de `src/` | Contenu |
|---|---|
| `main.js` | Démarrage, et accès aux règles pour les tests |
| `core/` | Règles métier pures. L'enfant est passé en paramètre ; ni DOM, ni état, ni langue (vérifié par le lint) |
| `data/` | Sourates, Juz, thèmes, icônes, valeurs par défaut, dates des vacances |
| `i18n/` | `L`, `G`, `N`, dates affichées, textes fixes |
| `state/` | Schéma, stockage, texte de sauvegarde, enfant affiché, état de l'écran |
| `regles/` | Liens entre `core/` et l'état de la tablette, et libellés de l'enfant affiché |
| `sync/` | `famille.js` (défis et malus partagés) et `supabase/` (liaison, envoi des copies, listes et plans, compte) |
| `ui/` | Écrans (`views/`), fenêtres (`components/`), actions, événements, `styles/` |
| `admin/` | Page réservée à l'administrateur, mot de passe et code : décors, invitation des familles (`docs/DECORS.md`) |
| `assets/`, `sw.js` | Images, modèle du service worker |

`public/` : manifeste, polices, icônes. Les variables d'état réaffectées depuis un autre module passent par un
accesseur (`setStore`, `setSt`, `setBadData`). `state/` et `sync/` n'importent pas `ui/` (vérifié par le lint) :
`src/main.js` leur branche l'alerte, la saisie en cours et l'affichage après un échange (`brancherAlerte`,
`brancherSaisie`, `surEchange`), avant la première écriture. Redessiner sans couper une saisie :
`ui/rafraichir.js`.

- État global : `store` (tout le stockage), `st` (enfant affiché, lu seulement par les écrans et les libellés, jamais
  par `core/`), `ui`, `SY` (synchronisation).
- Stockage : `localStorage`, clé `mesVacances.v2` (ancienne `mesVacances.v1`, migrée) ; le format interne est la
  version 4 (`store.v`) : un enfant a son plan affiché (`s`, `d`, `rec`, `old`, `dem`) et ses autres plans dans `pl`. Copies
  de secours, effacées par « Tout effacer » : `mesVacances.illisible.<horodatage>`, `mesVacances.avantRestauration`,
  `mesVacances.avantPlans`, `mesVacances.avantAcquis` (données d'avant la version 4, si la place le permet).
- Une seule fenêtre écrit (`aLaMain()` dans `state/store.js`, `ui/fenetre-unique.js`) : la dernière ouverte pose un
  jeton dans `zahrati.fenetre`, relu juste avant chaque écriture, envoi ou réponse appliquée. Une fenêtre qui reprend
  la main se recharge. Toute nouvelle écriture directe des données vérifie `aLaMain()`.
- Interface : routage par `#hash`, fenêtres via `openSheet`, actions via `data-act` + table `ACT` (`ui/actions.js` ;
  les paires « demander / `-ok` » sont fabriquées par `confirmee`). Toute valeur saisie passe par `esc()` avant
  `innerHTML`.
- Bascule enfant / parent (`ui/components/qui.js`) : la barre du haut, qui ne défile pas, porte le rond de l'enfant ;
  il ouvre « Qui utilise la tablette ? » (les enfants sans code, « Parent » avec le code) et le choix de la langue.
  Chez le parent, elle porte « Rendre la tablette aux enfants ». L'espace parent ne s'ouvre que par cette page,
  jamais par l'adresse `#parent` ni par l'historique. Démarrage : page de choix à plusieurs enfants, missions s'il est
  seul. Tout rechargement voulu par l'application passe par `recharger()` (`ui/recharger.js`), qui garde l'enfant et son
  écran.
- Barre du bas : Missions, Habitudes, Jardin, Résultats, et Défis si l'enfant en a. Le Jardin a deux onglets
  (`#duo`) : « Mes fleurs » et « Ma sourate » (`#hashr`), absents si l'enfant n'a pas de sourate (`majOnglets`). « Ma
  sourate » montre le collier de la sourate en cours, puis « Mes sourates » : un badge par sourate acquise ou en
  partie.
- Récitation : l'enfant touche « J'ai récité », les jours de récitation ; le parent répond « Confirmer » ou « Pas
  encore » dans « Attend votre réponse », même si le plan est fini. La fête et le certificat attendent que l'enfant
  reprenne la tablette (`ui/views/recitation.js`, `feterRecitation`). Il ne reste aucun bouton du parent chez
  l'enfant. La déclaration et les sourates déjà connues n'entrent dans la copie en ligne
  qu'avec le nouvel accord (`accordComplet`, `sync/supabase/envoi.js`) ; la tablette ne peut pas encore le connaître, donc
  rien n'en part. Le téléphone n'affiche pas la déclaration.
- Sourates déjà connues : le parent les coche dans « Plans et programme » (`k.conn`). Aucune étoile ni pièce ; elles
  comptent dans les badges 3, 5 et 10 sourates.
- Espace parent, sur la tablette : un espace à part, en plein écran (`data-espace` sur `<html>` : couleurs fixes, ni
  barre du bas ni décors), avec « Rendre la tablette aux enfants » qui reste en haut. Huit rubriques, une seule
  affichée à la fois (`ui.pr`). L'accueil (`ui.pr` vide) montre « Attend votre réponse », les demandes de tous les
  enfants (`attendReponse`), puis une carte par enfant (ses six rubriques : `ui.pr = 'enfant'`), « Enfants et famille »
  et « Réglages et sauvegarde » ; côte à côte sur grand écran, où le menu reste ensuite à côté de la rubrique.
- Premier lancement (`ui/components/profils.js`) : « Cet appareil est pour… », « Mes enfants » (la fiche, avec le code
  parent obligatoire, saisi deux fois) ou « Moi, le parent » (la connexion). Une tablette non reliée peut ensuite, en bas
  de « Réglages et sauvegarde », se « transformer en téléphone de parent » : profils effacés après avertissement. Le
  mot « mode parent » ne s'affiche plus ; on dit « Espace parent » / « ركن الوالدين ».
- Programme de départ (`ui/nouvel-enfant.js`, `ui/components/programme.js`) : rien n'est coché d'avance. Après la fiche,
  le parent compose « Son programme » (au moins une mission ; la sourate est obligatoire avec la mémorisation ou la
  révision). Enfant suivant : même étape, ou « Même programme que pour … ». Plus tard, ajouter une de ces deux missions
  demande la sourate si aucune n'a été choisie (`core/choix-sourates.js`, sans champ de données). `freshKid()` garde ses
  valeurs de repli : la lecture des données en dépend.
- Code parent à 4 chiffres, obligatoire (`ui/components/porte.js`) : le changer demande l'ancien, 5 codes faux font
  attendre 5 minutes. Le calcul mental ne sert plus qu'à une tablette sans code, ou 24 h après une demande « code
  oublié » ; reliée et en ligne, elle vérifie une fois le mot de passe du compte parent (`code-oublie.js`,
  `verifier-parent.js`). Essais, demande et date du changement : clé `zahrati.code`, hors sauvegarde. L'espace parent
  se ferme seul après 1 min dehors ou 5 min sans toucher (`ui/verrou.js`). Le code est en clair dans les données
  (F-10).
- Plans de vacances : le parent crée, affiche, renomme et retire des plans ; deux plans d'un même enfant ne se
  croisent pas (≤ 12). Un plan terminé se relit sans se modifier, sauf son nom (français `s.t`, arabe `s.ta`). En
  quittant l'espace parent, l'enfant revoit le plan du jour. Le même plan peut se créer pour plusieurs enfants : un
  refus pour un enfant annule tout et le nomme. Une tâche libre peut être rattachée à une langue (`lg`) avec un temps
  par jour (`m`).
- Mise à jour : quand une nouvelle version prend le relais, un bandeau « Recharger / Plus tard » s'affiche (jamais de
  rechargement automatique). L'espace parent indique la version (commit publié, `__VERSION__`). Une tablette laissée
  ouverte vérifie toutes les 30 min et à chaque retour.
- **Supabase est la seule base** ([ADR 0005](docs/adr/0005-une-seule-base.md)), en deux projets : test et production.
  Sans compte, les données des enfants restent sur la tablette. Une tablette se relie avec un code donné par un
  parent. Reliée, elle échange défis et malus (`echanger_famille`), envoie la copie de chaque enfant relié et accorde
  listes et plans (`sync/supabase/envoi.js`) : à l'ouverture, au retour dans l'application ou du réseau, peu après un
  changement, sinon toutes les 15 minutes (`sync/rythme.js`). Cachée, elle n'envoie que ce qui attend. Les étoiles,
  pièces et journées ne viennent jamais d'en ligne.
- Le téléphone du parent (compte e-mail) suit les enfants, répond aux demandes, règle listes et plans, crée les défis,
  invite un autre parent et gère les groupes de familles.
- Rapports techniques (`core/erreurs.js`, `sync/supabase/signaler.js`, premier import de `main.js`) : une erreur imprévue
  envoie version, écran, type et endroit du code, **jamais** le message. Liste blanche, tenue aussi par la base. Refus du
  parent : clé `zahrati.rapports`, hors des données et de la sauvegarde.
- **Firebase est abandonné** : l'application ne lui parle plus, et les derniers restes sont retirés (2026-12-31). Des
  données d'une tablette qui portent encore son ancien champ `sync` perdent ce seul champ à la lecture.

## Règles métier à ne jamais modifier sans accord explicite

Les « tests de caractérisation » du lot L0 existent pour figer ces règles avant tout découpage. Si tu penses qu'une règle est fausse, **signale-le et demande** : ne la corrige pas en silence.

- **Étoiles gagnées** = missions faites (+1 chacune, **sur la liste de tâches du jour** seulement) + 2 par journée complète + récitations + bonus + somme des prix de défis + pièces d'or converties ÷ 4. Récitation en cours : 10 étoiles le premier jour, puis 2 par jour suivant du plan, sans l'étoile de la mission « mémorisation » de ces jours (1 jour = 10, 2 jours = 12, 3 jours = 14) ; chaque ancienne récitation vaut 10.
- **Le passé est acquis** (décision du 2026-12-26, `src/core/acquis.js`) : à minuit, chaque journée garde ce qu'elle a rapporté (`x.g` : étoiles, pièces, journée complète). Ni un réglage (dates, type de journée, pièces par tâche, sourate, objectif), ni une saisie faite après coup ne le change : une mission oubliée hier se note encore, mais ne rapporte rien. Les jours suivants d'une récitation sont retenus à sa validation (`rec.s`) et ne se perdent plus ; elle ne s'annule que le jour même. **Une seule exception** (décision du 2026-12-31, `src/core/declaration.js`) : la récitation que l'enfant a déclarée (« J'ai récité », champ `dem` du plan) et que le parent confirme plus tard compte comme si elle avait été confirmée le jour de la déclaration. À minuit, la fleur qu'elle aurait complétée est mise de côté (`dem.f`) et rendue à la confirmation, alors définitive. Rien d'autre du passé ne bouge ; « Pas encore » ne donne rien. À la mise à jour, les journées passées ont gardé leur total du moment. Restent possibles sur un jour passé : la saisie des habitudes par le parent, le bonus et les malus.
- **Pièces d'or** : gagnées par les bonnes actions que le parent valide, et par les missions faites **hors de la liste du jour** (1 pièce par mission par défaut, 0 à 10 réglable par tâche dans `s.pcm` ; calculées, pas enregistrées). Bonnes actions : (1 à 20 pièces chacune, ≤ 12 actions au catalogue, ≤ 5 déclarations par jour, ≤ 10 en attente). Elles sont à l'enfant, pas à un plan. L'enfant demande de convertir des blocs de 4 pièces contre 1 étoile ; les pièces demandées sont réservées jusqu'à la réponse du parent. Jamais plus de pièces converties que de pièces gagnées. Pas de classement, de malus ni de défi sur les pièces. Locales à la tablette (non synchronisées) pour l'instant.
- **Habitudes du jour** (`src/core/habitudes.js`, catalogue `k.ha`, ≤ 8, 4 au départ : lit, dents, eau, lecture) : l'enfant coche, une fois par jour et seulement aujourd'hui ; le parent valide (une par une ou « tout valider ») ; chaque habitude validée rapporte les pièces d'or de son catalogue (0 à 20, 1 par défaut ; à 0, elle se coche et se valide sans rien rapporter, affichée « sans pièce »). Elles passent par `ba` : cochée, elle attend dans `ba.req` avec `h` (habitude) et `jr` (jour), validée elle devient une ligne de `ba.got`. Elles ne comptent pas dans les limites des bonnes actions libres (5 par jour, 10 en attente). Rien n'est gagné avant la validation. `ba.got` garde les 3000 dernières lignes (était 500).
- **Étoiles disponibles** = max(0, gagnées − dépensées (récompenses obtenues) − réservées (demandes en attente) − malus retirés). **Dette** = ce que les malus retirent au-delà : max(0, malus retirés − max(0, gagnées − dépensées − réservées)). Les malus étant soustraits du cumul des étoiles gagnées, la dette se rembourse toute seule avec les étoiles gagnées ensuite, et s'efface si le parent supprime le malus ou baisse le coefficient. Affichée « dette de N étoiles ».
- **Malus** : valeur `v`, ou `floor(v/2)` si le malus est marqué « racheté ». **Malus retirés** = `floor(somme de ces valeurs × coefficient)`. Le coefficient vaut pour toute la famille : 0, 0,5 ou 1, **0 par défaut** (`store.mco`). Il s'applique à tous les malus notés, anciens compris, et les données des malus ne sont jamais effacées. Tant qu'il vaut 0, l'enfant ne voit aucun malus ; au-dessus, il les revoit. Le parent le règle à côté de la liste des malus, sur la tablette ou sur le téléphone ; il voyage par la copie vers le téléphone (`coefMalus`) et par Supabase (ligne `reglages` de genre `coef`, migration 10).
- **Classement équitable** : réussi / requis, de d1 à min(d2, aujourd'hui). **Défi d'équipe** réussi si le total de journées complètes atteint `o`, le bonus `b` va aux participants. Les prix sont idempotents (`prix.some(id)`).
- 13 badges de plan, plus des badges cumulés sur tous les plans : sourates mémorisées (3, 5, 10 sourates entières, récitées ou cochées « déjà connues » par le parent, chacune comptée une fois ; cocher ne donne ni étoile ni pièce, liste `k.conn` de l’enfant, dans la copie en ligne seulement avec le nouvel accord), sourates révisées (20, 37, 80 distinctes), heures par langue (2, 5, 10, 20 h ; anglais, français, arabe), visibles si l'enfant a l'activité. Étoiles, récompenses, bonus et badges se cumulent d'un plan à l'autre. Limites : 8 enfants, programme ≤ 62 jours, ≤ 10 tâches (`MAXT`), ≤ 60 versets (`MAXV`), défi ≤ 8 participants, malus de 1 à 50. Identifiants : `/^[A-Za-z0-9]{4,40}$/`.

## Où on en est (2026-12-31)

- **Flux** : une PR vise `dev` (branche par défaut ; sa version d’essai, https://dev.holidaysapp-dev.pages.dev,
  utilise le projet Supabase de test). Une PR `dev` → `main` publie sur les tablettes (projet de production) :
  seulement après essai et accord, et avec les migrations déjà installées en production
  (`docs/MISE-EN-PRODUCTION.md`).
- **Publié sur les tablettes** (`main`, PR 102, version `72d3508`, 2026-12-31) : `zahrati.app`, comptes et invitations,
  plusieurs groupes, défis créés sur le téléphone, puis (PR 93 à 100) fenêtre unique, code parent obligatoire, bascule,
  Jardin à deux onglets, sourates déjà connues, « Attend votre réponse », même bande sur toutes les pages.
- **Bases** : 21 migrations dans le dépôt. La 16 (effacement automatique, `docs/securite/conception-effacement.md`), la
  17 (rapports techniques, `docs/securite/conception-erreurs.md`), la 18 (connexion en deux étapes de la page
  `admin/`, `docs/DECORS.md`), la 19 (inviter une famille depuis cette page,
  `docs/securite/conception-inviter-famille.md`), la 20 (l'accord le plus récent reste) et la 21 (un envoi et une décision du
  parent l'un après l'autre, verrous toujours pris dans le même ordre : son en-tête le décrit) ne sont installées nulle part. Les 15 premières sont en production d'après les notes du projet (2026-12-29) : à
  contrôler dans Supabase avant une publication qui en dépend.
- **Lots de l'audit** : L0 à L4 et L7 sont publiés. L5 : le passé acquis (données en version 4) et le journal des
  étoiles (`src/core/journal.js`, dérivé et jamais enregistré, égal à `stars()`, encore utilisé par aucun écran ;
  `docs/conception-journal-etoiles.md`) sont dans `dev`, pas encore sur les tablettes. Reste L6 (optimisation
  légère).
- **Bascule, étapes 3 à 5** (espace parent en plein écran, maquette A ; « J'ai récité » ; premier lancement « Cet
  appareil est pour… ») : la bascule est complète dans `dev`, pas sur les tablettes. Avant de publier : essai par deux
  familles, sans aide, puis accord du propriétaire.
- **Défauts de l'audit** : restent F-08 (identité du parent sur la tablette) et F-10 (code parent en clair). Les
  autres sont corrigés, avec un test chacun dans `tests/e2e/`.
- « Mon objectif » et le mot du bonus restent sur la tablette : ils ne sont pas envoyés au téléphone.
- **Calendrier** : gel des publications du 8 février 2027 à la fin des vacances de février (corrections seulement).
- Textes arabes neufs : à relire dans `docs/traductions-a-relire.md` (validés : `docs/traductions-relues.md`).

## Plan de travail (ordre validé par le propriétaire le 2026-12-31)

1. Tests rapides, documentation, retrait des restes de Firebase.
2. Séparation des modules : `state/` et `sync/` n'importent plus `ui/` (fait le 2026-12-31).
3. Étapes 3 à 5 de la bascule : espace parent en plein écran, plus aucun bouton du parent chez l'enfant, premier
   lancement « Cet appareil est pour… ».
4. Essai par deux familles.
5. L5, le journal des étoiles, avec types et tests (déjà terminé, dans `dev`).
6. Grande échelle, palier par palier ([ADR 0007](docs/adr/0007-architecture-par-paliers.md)).

L6 (optimisation légère) vient après le Ramadan. Chaque étape doit rester déployable.

## Façon de travailler

- Une branche et une pull request par lot ou par correctif : `feature/…`, `fix/…`, `chore/…`, `docs/…`. Commits au format Conventional Commits (`feat:`, `fix:`, `refactor:`, `test:`, `docs:`, `chore:`).
- **Ne pousse rien et ne fusionne rien sans que le propriétaire l'ait demandé.**
- Avant de modifier du code existant : lance les tests, et ajoute un test qui échoue pour chaque défaut corrigé.
- Le nom du cache du service worker est calculé à la construction (`scripts/service-worker.mjs`) : rien à
  incrémenter. Les fichiers copiés tels quels sont dans `public/`, le modèle du service worker dans `src/sw.js`.
- Pas de framework d'interface. Surveille le poids, en deux budgets contrôlés par `npm run taille` : le **noyau** (fichiers téléchargés à l'installation du service worker, gzip) ≤ 360 Ko, et les **images à la demande** (dossier `img/` de la construction) ≤ 1500 Ko, avec **30 Ko au plus par image WebP**. Les images en pâte à modeler sont dans `src/assets/illustrations/` (noyau, précachées : à réserver à ce qui doit être beau dès le premier lancement) ou `src/assets/a-la-demande/` (toutes rangées au premier lancement par `garderImages()`, application au repos, ou à la première vue ; gardées dans le cache `mes-vacances-img`, qui survit aux versions car leur nom contient leur empreinte ; sans connexion et jamais vues, un émoji les remplace, voir `repli()`). Pour en ajouter : `node scripts/images.mjs <image ou dossier> [--noyau | --demande] [--taille 288]` (coupe, met au carré, réduit, WebP) ; les originaux de 2000 px ne vont pas dans le dépôt. Les autres illustrations sont des `<symbol>` SVG du sprite `src/ui/components/illustrations.js` ; tout s'affiche avec `ill('nom')`. La carte « à faire maintenant », la série de jours et le niveau (`src/core/progression.js`) sont de l'affichage seulement, sans effet sur les étoiles ni les pièces.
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
- **Tests** (règle du 2026-12-31) : sur le PC, les sessions lancent seulement les tests liés à leur changement
  (`npx playwright test tests/e2e/<fichier>`, `npm run test:rapide`) ; GitHub fait la suite complète avant chaque
  fusion, et rien n'est fusionné sans CI verte. `npm run lint`, `npm run format:check` et `npm run textes` restent
  locaux, avant de pousser.
  Les tests de l'espace parent ouvrent la rubrique voulue avec `espaceParent(page, 'rubrique')` ou `rubrique(page, id)`.
- Édition de plusieurs fichiers : écris un script Python dans le dossier temporaire de la session avec l'outil
  d'écriture, avec une fonction `edit(chemin, [(ancien, nouveau)])` qui vérifie que chaque texte est unique ; ne passe
  pas par des commandes `heredoc` contenant du code de suppression (le contrôle de sécurité les refuse).
- **Quels tests lancer** (le filtre porte sur le nom du fichier) :

| Rubrique touchée                    | Commande                                                   |
| ----------------------------------- | ---------------------------------------------------------- |
| Habitudes                           | `npx playwright test habitudes`                            |
| Plans de vacances                   | `npx playwright test plans`                                |
| Pièces d’or, étoiles, dette         | `npx playwright test pieces`                               |
| Espace parent (tablette)            | `npx playwright test famille parent-rubriques confirmations` |
| Mode parent, suivi à distance       | `npx playwright test mode-parent suivi lien-parent`        |
| Malus, listes, réponses à distance  | `npx playwright test malus suivi-listes reponses`          |
| Récitation (« J'ai récité »)        | `npx playwright test declaration jai-recite acquis`        |
| Code parent, fermeture automatique  | `npx playwright test code-parent`                          |
| Sauvegarde, stockage, mot de passe  | `npx playwright test sauvegarde stockage mot-de-passe`     |
| Règles (`src/core/`)                | `npx playwright test unit --only-changed=origin/dev`, puis `npx playwright test caracterisation` |

  Ces filtres servent sur le PC ; la suite complète est faite par la CI, avant chaque fusion.
- Reste lisible : pas de ligne de plus de 120 caractères dans le code nouveau (quelques gabarits HTML repris de l'ancien fichier les dépassent encore : à reprendre si on les touche).

## Confidentialité et sécurité (le dépôt sera public)

- **Aucune donnée réelle** dans le dépôt : ni prénoms d'enfants, ni sauvegarde exportée, ni capture d'écran montrant un code de liaison ou d'invitation.
- Aucun secret : ni mot de passe, ni jeton, ni clé `service_role`. Les clés « anon » de Supabase sont publiques par conception, rien d'autre ne l'est.
- Les jeux de test sont **fabriqués** (voir `tests/legacy/test6.py` pour des constructeurs de données).
- Le PIN parent d'une tablette permet de créer des malus ou des défis pour tous les enfants de la famille : c'est connu, à traiter avec les comptes (Phase 2).
- Un code de liaison ou d'invitation ne doit aller que vers les appareils du parent ou la personne invitée.
- Les enfants sont mineurs et les données ont un caractère religieux : le cadrage RGPD (issue PH0-26) est à faire avant toute ouverture au-delà de la famille.

## Lancer l'application et les tests aujourd'hui

- `npm run dev` pour développer, `npm run build` puis `node scripts/serveur.mjs` pour servir `dist/`. Commandes de
  test : `README.md`, « Tests ». Le service worker ne fonctionne que sur `https://` ou `127.0.0.1`.
- La publication est faite par `.github/workflows/deploy.yml` (`main`) et `deploy-dev.yml` (`dev`), après les tests.
- Base locale et tests SQL : `supabase/README.md`.
- `tests/legacy/` : anciens scripts exploratoires en Python, sans assertions, hors de la CI.

## Décisions encore ouvertes (demande avant de trancher)

1. Licence : le dépôt est public et n'en a pas.
2. TypeScript, ou types vérifiés dans des commentaires, pour `core/`, `state/`, `sync/` : à trancher avant L5.
3. Chaque palier de l'ADR 0007, avant d'être construit ou payé.
