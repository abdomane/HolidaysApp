# Étape 5 — Tests multi-appareils et contrôle avant publication

Inventaire à appliquer manuellement. Aucun test, workflow ou état de migration n’est modifié ici.

## 1. Couverture multi-appareils déjà présente

Éviter de refaire un test générique « deux tablettes » : il existe déjà.

- `tests/e2e/famille.spec.js:1-150` — ouvre deux tablettes Playwright et vérifie leur échange de scores, défis et
  malus.
- `tests/support/faux-famille.js:1-90` — serveur Supabase simulé en mémoire pour ces tablettes ; vérifie les données
  envoyées et reçues, mais répond immédiatement et ne simule pas de réponses réseau désordonnées.
- `tests/e2e/famille.spec.js:150-210` — hors connexion, retrait et données qui restent locales.
- `tests/e2e/liaison.spec.js:382-425` et `tests/e2e/suivi-listes.spec.js:133-155` — versions modifiées ailleurs et
  conflits de listes entre le parent et la tablette.
- `tests/e2e/plans-telephone.spec.js`, `tests/e2e/plans-telephone-programme.spec.js` et
  `tests/e2e/plans-telephone-taches.spec.js` — le parent modifie des plans et la tablette reçoit les versions.
- `tests/unit/plans-en-ligne.spec.js:151-180` — cas de changement concurrent pendant une modification de plan.
- `tests/support/serveur-parent.js` — faux backend du téléphone parent ; son état comprend les copies, les listes et les
  appareils reliés.

Ces tests sont locaux et déterministes : ils ne se connectent pas à la base de production.

## 2. Scénario complémentaire proposé

Le manque ciblé n’est pas le nombre de clients, mais la combinaison en un seul parcours et l’ordre des réponses.

- À ajouter dans `tests/e2e/famille.spec.js`, ou dans un nouveau fichier E2E dédié : un parent et deux tablettes
  simulés partagent le même état Supabase fabriqué.
- Le parent modifie une liste ou un plan ; les deux tablettes récupèrent la même version.
- Pendant un échange, une tablette modifie aussi cet élément ; vérifier le conflit, la version gardée et l’absence de
  doublon après un nouvel échange.
- Pour rendre la course reproductible, ajouter au faux serveur de test un contrôle explicite du retard/de l’ordre des
  réponses (`tests/support/faux-famille.js` ou `tests/support/serveur-parent.js`). Ne pas ajouter de délais aléatoires.
- Garder les règles d’accès et l’isolation entre familles dans les tests SQL pgTAP, notamment
  `supabase/tests/plusieurs-groupes.test.sql` ; l’E2E ne remplace pas ces tests.

Tests E2E à lancer pour ce parcours :

```text
npx playwright test famille liaison suivi-listes plans-telephone plans-telephone-programme plans-telephone-taches
```

## 3. État des migrations avant de publier

- `.github/workflows/db.yml` démarre une base Supabase locale, joue les migrations, lance pgTAP et le lint SQL. Il ne
  vérifie pas les migrations des projets hébergés.
- `docs/MISE-EN-PRODUCTION.md` contient la checklist des migrations test et production. Confirmer l’état réel dans
  chacun des projets avant de cocher ou de publier.
- `supabase/README.md` indique encore un état des migrations 1 à 10 ; voir aussi
  `docs/etapes/ETAPE-3-DOCUMENTATION.md`.
- Le dépôt contient 15 fichiers SQL sous `supabase/migrations/`. La présence d’un fichier n’établit pas que la migration
  est installée sur test ou production.

Pour contrôler l’historique d’un projet avant publication, le propriétaire peut consulter les migrations appliquées
dans Supabase ou utiliser `npx supabase migration list --remote` pour le projet lié (option vérifiée avec le CLI 3.7.0).
La commande liste les fichiers locaux et l’historique distant ; elle ne doit pas servir à appliquer une migration.
Confirmer que le projet lié est bien test ou production avant de la lancer. Le CLI peut demander une autorisation
`database_write` selon le mode de connexion : ne poursuivre qu’avec les accès autorisés, sans mettre de mot de passe
dans le dépôt ou une conversation.

## Ordre suggéré

1. Confirmer les migrations installées sur test et production.
2. Ajouter le scénario combiné uniquement s’il couvre une course ou un cas parent-plusieurs-tablettes absent des tests
   existants.
3. Garder la CI SQL locale comme garde-fou et actualiser la checklist de publication manuellement.
4. Avant un commit, exécuter la suite complète et attendre la CI verte ; ne jamais publier sans accord du propriétaire.
