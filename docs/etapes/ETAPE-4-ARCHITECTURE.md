# Étape 4 — Endroits à revoir pour les frontières entre modules

Inventaire de lecture seule pour préparer le travail manuellement. Aucun changement de code n’est proposé comme déjà
appliqué. Les extraits et emplacements ci-dessous décrivent les imports présents dans le dépôt au 2026-12-30.

**Fait le 2026-12-31** : les sections 1 et 2 et, dans la section 4, les règles ESLint de `src/state/**` et
`src/sync/**`. `src/main.js` branche l'alerte, la saisie en cours et l'affichage après un échange ; `softRender`,
`afterFam` et l'annonce d'un malus sont dans `src/ui/rafraichir.js`. Restent la section 3 (`ui/` vers `sync/`), sa
règle ESLint et le contrôle des cycles. Le texte ci-dessous décrit le dépôt d'avant.

## 1. État → interface : dépendance à retirer en premier

- `src/state/store.js:4` importe `showAlert` depuis `src/ui/alerte.js`.
- `src/ui/alerte.js:4` importe en retour l’état du store (`LS`, `badData`, `readOnly`, `saveFailed`). C’est un cycle
  direct entre `state` et `ui`.
- `src/state/store.js:59-64` appelle l’alerte après une écriture et en cas d’échec.

**Piste** : faire remonter l’état d’écriture depuis `state` et laisser l’interface afficher l’alerte. Le branchement
peut être fait dans `src/main.js`, qui démarre déjà les modules. Garder les comportements de sauvegarde et d’alerte
identiques.

## 2. Synchronisation → interface : séparer effets de données et rendu

- `src/sync/famille.js:11-14` importe des composants de `ui`, le DOM et `ui/render.js`.
- `src/sync/famille.js` appelle notamment `render()` et `toast()` après les échanges ; il gère aussi célébrations et
  accès au document.
- `src/sync/supabase/suivi.js:3` importe `isTyping` depuis `src/ui/dom.js`.

**Piste** : la synchronisation met à jour l’état et renvoie ou émet un résultat ; le niveau d’application/UI décide
ensuite du rendu, des notifications et des célébrations. `src/main.js` peut servir de point de branchement. Le cas
`isTyping` demande de décider comment différer les mises à jour pendant une saisie sans importer l’UI depuis `sync`.

## 3. Interface → synchronisation : réduire les imports directs

Les fichiers UI suivants importent directement des modules `sync`. Les regrouper par responsabilité et migrer
progressivement vers un point de branchement, sans déplacer toutes les fonctions dans une seule PR.

| Fichier UI                                                               | Imports directs de `sync/`                                                       |
| ------------------------------------------------------------------------ | -------------------------------------------------------------------------------- |
| `src/ui/actions.js`                                                      | `famille.js`, `supabase/liaison.js`, `supabase/suivi.js`, `supabase/reglages.js` |
| `src/ui/components/code-oublie.js`                                       | `heure.js`, `supabase/suivi.js`                                                  |
| `src/ui/components/profils.js`                                           | `supabase/suivi.js`                                                              |
| `src/ui/events.js`                                                       | `famille.js`, `supabase/suivi.js`                                                |
| `src/ui/periode.js`                                                      | `supabase/suivi.js`                                                              |
| `src/ui/reponses.js`                                                     | `famille.js`                                                                     |
| `src/ui/restauration.js`                                                 | `supabase/suivi.js`                                                              |
| `src/ui/views/defis-creer.js`, `src/ui/views/defis.js`                   | `famille.js`                                                                     |
| `src/ui/views/demenagement.js`                                           | `supabase/projets.js`                                                            |
| `src/ui/views/grande-famille.js`, `src/ui/views/inviter.js`              | `supabase/suivi.js`                                                              |
| `src/ui/views/lien-parent.js`                                            | `supabase/lien.js`, `supabase/suivi.js`                                          |
| `src/ui/views/listes-en-ligne.js`                                        | `supabase/suivi.js`                                                              |
| `src/ui/views/mon-compte.js`, `src/ui/views/mot-de-passe.js`             | `supabase/suivi.js`                                                              |
| `src/ui/views/parent-famille.js`                                         | `famille.js`, `supabase/suivi.js`                                                |
| `src/ui/views/parent-suivi.js`, `src/ui/views/suivi-famille.js`          | `supabase/suivi.js`                                                              |
| `src/ui/views/suivi-modifier.js`, `src/ui/views/suivi-plans-modifier.js` | `supabase/suivi.js`                                                              |

`src/main.js` et `src/ui/events.js` sont les premiers endroits à examiner pour le branchement : le premier est déjà
l’orchestrateur de démarrage, le second reçoit les gestes de l’utilisateur. Éviter de faire dépendre `state` de `sync`
pour contourner ces imports.

## 4. Règles d’architecture à compléter

- `eslint.config.js` contient déjà une règle interdisant à `src/core/**` d’importer `ui`, `state`, `sync`, `i18n` ou
  `regles`.
- Une fois les dépendances ci-dessus retirées, ajouter des interdictions ciblées pour empêcher :
  - `src/state/**` d’importer `src/ui/**` ;
  - `src/sync/**` d’importer `src/ui/**` ;
  - `src/ui/**` d’importer directement `src/sync/**`, si le point de branchement choisi le permet.
- Tester aussi les cycles d’import. Les imports listés ici sont vérifiés dans le code ; le nombre total de cycles n’a pas
  été recalculé dans cet inventaire.

## Ordre suggéré et tests

1. Découpler `state/store.js` de l’alerte UI ; vérifier `tests/e2e/stockage.spec.js` et les tests de sauvegarde.
2. Découpler les notifications et le rendu de `sync/famille.js` ; vérifier `tests/e2e/famille.spec.js`,
   `tests/e2e/defis-telephone.spec.js`, `tests/e2e/suivi-famille.spec.js` et `tests/e2e/suivi-listes.spec.js`.
3. Migrer les appels directs UI → sync domaine par domaine ; lancer les tests ciblés correspondants à chaque lot.
4. Ajouter ensuite les règles ESLint et le contrôle de cycles ; terminer par `npm run verifier` avant un commit.

Les modules concernés touchent à la sauvegarde, aux échanges distants et aux interactions en cours : conserver les
comportements existants et faire des changements petits, avec tests, plutôt qu’une réorganisation générale.
