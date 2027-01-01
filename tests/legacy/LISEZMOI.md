# Tests exploratoires (hérités)

Scripts Python écrits pendant le développement des versions 1 à 4 et pendant l'audit de la Phase 0. Ils pilotent l'application avec Playwright et prennent des captures. **La plupart n'ont pas d'assertions** : ils affichent des résultats à relire. Ils servent de point de départ au lot L0, qui les transforme en vrais tests (Vitest et Playwright, voir `docs/ORGANISATION-DU-REPO.md`).

| Fichier | Ce qu'il explore |
|---|---|
| `test1.py` à `test5.py` | Journée complète et étoiles, mémorisation et récitation, migrations des anciennes versions, interface arabe, onglets et cartes de l'espace parent |
| `test6.py` | Défis, malus, synchronisation entre deux tablettes par Firebase ; gardé pour les constructeurs de données `kid`, `full`, `mk`, repris par `test9_xss.py` et `test10_perf.py` |
| `test7.py` | Choix de l'enfant, cartes malus, défis et famille, cas d'erreur de la synchronisation (clé trop courte, base injoignable) |
| `test9_xss.py` | Injection de HTML dans 9 champs |
| `test10_perf.py` | Temps de chargement et d'affichage avec 8 enfants et 8 défis |
| `test11_risks.py` | Vérification des défauts F-02 et F-04 |

Retirés le 2026-12-31 avec Firebase : `fakefb.py` (faux serveur Firebase) et `test8.py` (invitation par la clé de
famille).

**Aucun de ces scripts n'a été relancé depuis.** `test6.py` et la partie « famille » de `test7.py` visent des écrans
Firebase qui n'existent plus ; les autres visent d'anciens écrans et des chemins en dur.

## Avant de les lancer

- Servir l'application sur le port 8765 : `python3 -m http.server 8765` depuis la racine du dépôt.
- Bibliothèques Python utilisées : `playwright` (puis `playwright install chromium`), `opencv-python`, `numpy`, `zxing-cpp`.
- **Chemins en dur** : `/home/claude/build/shots` (captures) et `/home/claude/app/index.html` (`test10_perf.py`) sont à remplacer par des chemins relatifs. `test9_xss.py` et `test10_perf.py` lisent le début de `test6.py` avec `exec` : ils ne fonctionnent pas isolés.
- Les données de test sont fabriquées. Aucune donnée réelle ne doit y entrer.
