# 0001 — Outillage du lot L0

**Statut** : accepté.

**Décision** : Node 24 ou plus, ESLint, Prettier (nouveaux fichiers seulement), Playwright comme seul outil
de test. L'application reste servie telle quelle, sans étape de construction.

**Raisons** : poser un filet de sécurité sans toucher à `index.html`.

**À revoir au lot L2** : Vite, Vitest et TypeScript progressif.

**Détail** : les tests des règles ajoutent une ligne d'exposition dans la copie de la page servie au
navigateur de test. Cette ligne disparaîtra quand les règles seront dans `src/core/`.
