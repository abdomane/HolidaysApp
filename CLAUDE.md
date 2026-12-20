# Mes vacances (HolidaysApp)

Application web installable (PWA) de suivi du programme de vacances d'enfants (CM1) : mémorisation d'une sourate, révision du Juz Amma, anglais, lecture d'histoires en arabe. Étoiles, récompenses, badges, malus, défis entre enfants, interface française et arabe (RTL). Usage prévu : la famille du propriétaire (enfants, neveux, nièces), avec la possibilité de grandir ensuite.

**Lis d'abord** `docs/PHASE-0-AUDIT.md` (état du code, défauts F-01 à F-11, plan en lots L0 à L7) puis `docs/ORGANISATION-DU-REPO.md` (arborescence cible, CI, environnements, backlog). Ce fichier n'en est qu'un résumé : en cas de doute, les deux documents font foi.

## Langue et ton

- Le propriétaire écrit en français et se fait appeler « tu ». Réponds en français, avec « tu ».
- Textes de l'application : **« tu »** pour ce que lit l'enfant, **« vous »** pour l'espace parent.
- Chaque texte visible est une paire `L('français', 'arabe')`. Ne crée jamais un texte avec une seule langue. Les accords féminin/masculin passent par `G(f, m)`, les nombres par `N` et `pl`.

## État actuel (v4, tout est dans `index.html`)

- Un seul fichier, JavaScript sans framework : `index.html` (~2 100 lignes, script de la ligne ~561 à la fin, 9 blocs `<style>` dans le corps). À côté : `sw.js` (service worker, cache `mes-vacances-v5`), `manifest.json`, `fonts.css` (3 polices WOFF2 en base64), 4 icônes, `LISEZMOI.txt` (guide parent).
- État global : `store` (tout le stockage), `st` (enfant courant, lu environ 216 fois), `ui`, `SY` (synchronisation). `withKid(k, fn)` échange `st` temporairement.
- Stockage : `localStorage`, clé `mesVacances.v2` (ancienne `mesVacances.v1`, migrée).
- Interface : routage par `#hash`, 6 écrans, fenêtres via `openSheet`, actions via `data-act` + table `ACT` (92 actions). Toute valeur saisie passe par `esc()` avant `innerHTML`.
- Espace parent protégé par un PIN et une porte de calcul mental. Le PIN est en clair dans les données (F-10).
- Synchronisation **provisoire** : Firebase Realtime Database en REST (`familles/<clé>/{info, enfants/<gid>, defis/<id>, malus/<gid>/<id>}`), règles proposées dans `FB_RULES`, sondage toutes les 60 s, envoi 4 s après chaque `save()`. Elle sera remplacée par Supabase (Phase 4).

## Règles métier à ne jamais modifier sans accord explicite

Les « tests de caractérisation » du lot L0 existent pour figer ces règles avant tout découpage. Si tu penses qu'une règle est fausse, **signale-le et demande** : ne la corrige pas en silence.

- **Étoiles gagnées** = missions faites (+1 chacune, sur la liste de tâches du jour) + 2 par journée complète + 10 par récitation (en cours et anciennes) + bonus + somme des prix de défis.
- **Étoiles disponibles** = max(0, gagnées − dépensées (récompenses obtenues) − réservées (demandes en attente) − malus). Aujourd'hui l'excédent de malus est perdu, il ne devient pas une dette (décision ouverte, voir plus bas).
- **Malus** : valeur `v`, ou `floor(v/2)` si le malus est marqué « racheté ».
- **Classement équitable** : réussi / requis, de d1 à min(d2, aujourd'hui). **Défi d'équipe** réussi si le total de journées complètes atteint `o`, le bonus `b` va aux participants. Les prix sont idempotents (`prix.some(id)`).
- 13 badges. Limites : 8 enfants, programme ≤ 62 jours, ≤ 10 tâches (`MAXT`), ≤ 60 versets (`MAXV`), défi ≤ 8 participants, malus de 1 à 50. Identifiants : `/^[A-Za-z0-9]{4,40}$/`.
- Clé de famille : 20 à 40 caractères alphanumériques (24 générés). Adresse de base : seulement `https://…firebaseio.com`, `https://…firebasedatabase.app`, ou `http://127.0.0.1` depuis une page locale (`okUrl`).

## Défauts connus, à corriger au lot L1 (détails dans l'audit)

| Réf. | Défaut | Repère |
|---|---|---|
| F-01 | `saveNow` avale les erreurs d'écriture | `index.html` ~l.885 |
| F-02 | Un JSON illisible est écrasé à la première saisie | chargement du stockage |
| F-03 | La restauration d'une sauvegarde ne fait pas de copie préalable | action `bk-load` ~l.1993 |
| F-04 | La sauvegarde exportée contient `pin`, `sync.fam` et `gid` | à retirer, régénérer les identifiants à la restauration |
| F-05 | Le service worker supprime **tous** les autres caches de l'origine | `sw.js`, événement `activate` : ne supprimer que les caches commençant par `mes-vacances-` |
| F-06 | « Tout effacer » laisse des enfants fantômes dans la base en ligne | action `reset-ok` |
| F-07 | Dates de vacances en dur | `const HS`, `HE` ~l.646 |
| F-09 | `rid()` retombe sur `Math.random` | génération d'identifiants |

## Plan de travail (ordre à respecter)

1. **L0** Filet de sécurité : vrais tests avec assertions (étoiles, badges, plan, défis sur 3 jeux de données), ESLint + Prettier, CI. Les scripts exploratoires de `tests/legacy/` servent de base, mais n'ont pas d'assertions.
2. **L1** Correctifs de données F-01 à F-07 et F-09, sur le fichier actuel.
3. **L2** Découpage en modules (voir l'arborescence de `docs/ORGANISATION-DU-REPO.md`), sans changer le comportement. 4. **L3** Suppression de l'état global `st`. 5. **L4** Factorisation ciblée. 6. **L5** Registre d'événements d'étoiles. 7. **L6** Optimisation légère. 8. **L7** Nettoyage.
- Les phases 1 à 8 de la feuille de route (Supabase, comptes, migration, synchronisation, freemium, communauté, sécurité, bêta) viennent ensuite. Chaque étape doit rester déployable.

## Façon de travailler

- Une branche et une pull request par lot ou par correctif : `feature/…`, `fix/…`, `chore/…`, `docs/…`. Commits au format Conventional Commits (`feat:`, `fix:`, `refactor:`, `test:`, `docs:`, `chore:`).
- **Ne pousse rien et ne fusionne rien sans que le propriétaire l'ait demandé.**
- Avant de modifier du code existant : lance les tests, et ajoute un test qui échoue pour chaque défaut corrigé.
- Après toute modification de `index.html`, `fonts.css` ou des icônes : **incrémente le nom du cache dans `sw.js`** (`mes-vacances-v6`, etc.), sinon les tablettes gardent l'ancienne version.
- Pas de framework d'interface. Surveille le poids : 225 Ko compressés aujourd'hui pour les 8 fichiers servis, icônes comprises. Un budget chiffré est à fixer au lot L0.
- Reste lisible : pas de ligne de plus de 120 caractères dans le code nouveau (l'existant a des lignes de plus de 1 000 caractères, à découper au lot L2).

## Confidentialité et sécurité (le dépôt sera public)

- **Aucune donnée réelle** dans le dépôt : ni prénoms d'enfants, ni sauvegarde exportée, ni capture d'écran montrant une clé de famille ou une adresse de base.
- Aucun secret : ni mot de passe, ni jeton, ni clé `service_role`. Les clés « anon » de Supabase sont publiques par conception, rien d'autre ne l'est.
- Les jeux de test sont **fabriqués** (voir `tests/legacy/test6.py` pour des constructeurs de données).
- Le PIN parent d'une tablette permet de créer des malus ou des défis pour tous les enfants de la famille : c'est connu, à traiter avec les comptes (Phase 2).
- Le lien d'invitation et la clé de famille ne doivent aller que vers les appareils du parent.
- Les enfants sont mineurs et les données ont un caractère religieux : le cadrage RGPD (issue PH0-26) est à faire avant toute ouverture au-delà de la famille.

## Lancer l'application et les tests aujourd'hui

- Servir à la main : `python3 -m http.server 8765` à la racine, puis ouvrir `http://127.0.0.1:8765/index.html`. Le service worker et la synchronisation ne fonctionnent que sur `https://` ou `http://127.0.0.1` : pas depuis `file://`.
- Tests exploratoires (`tests/legacy/`) : Python avec Playwright, OpenCV, NumPy et zxing-cpp (à vérifier au premier lancement). Ils supposent l'application servie sur le port 8765 et le faux Firebase `tests/legacy/fakefb.py` sur le port 8766 (`python3 fakefb.py 8766`). Ils contiennent des chemins en dur (`/home/claude/...`) à adapter. Voir `tests/legacy/LISEZMOI.md`.

## Décisions encore ouvertes (demande avant de trancher)

1. Dépôt public (nécessaire pour GitHub Pages gratuit) ou hébergement différent. Licence à choisir avant la mise en public.
2. **Nom définitif du dépôt** : l'adresse `https://abdomane.github.io/HolidaysApp/` sera celle des tablettes, et les données locales sont rattachées à l'adresse. Ne la change pas ensuite.
3. Outil de construction (Vite recommandé) et TypeScript progressif pour `core/`, `state/`, `sync/`.
4. Excédent de malus : perdu (comportement actuel) ou transformé en dette.
5. Hébergement : état de GitHub Pages à confirmer auprès du propriétaire (le dépôt était privé la dernière fois).
