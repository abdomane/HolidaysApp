# Étape 6 — Parcours, RTL, accessibilité et poids

Inventaire des vérifications à faire manuellement. Aucun écran, test ou budget n’est modifié ici.

## 1. Parcours enfant et parent

Les principaux parcours ont déjà des tests E2E ; les relire avant d’ajouter des doublons :

- `tests/e2e/parcours.spec.js` — missions, saisie et restauration.
- `tests/e2e/accueil.spec.js`, `tests/e2e/mode-parent.spec.js` et `tests/e2e/bascule.spec.js` — arrivée, choix enfant/parent
  et retour aux enfants.
- `tests/e2e/parent-rubriques.spec.js`, `tests/e2e/retour-rubriques.spec.js` et `tests/e2e/suivi-famille.spec.js` —
  espace parent sur tablette et téléphone.
- Écrans enfant : `habitudes.spec.js`, `plans-ecrans.spec.js`, `ecrans-resultats.spec.js` et `defis-telephone.spec.js`.

**À compléter par essai manuel** : dérouler les tâches quotidiennes avec un enfant, puis les actions parentales courantes
(valider une demande, modifier un plan, revenir au mode enfant), sur les appareils réellement utilisés par la famille.

## 2. Arabe, RTL et petits écrans

- `tests/e2e/signes-arabe.spec.js` — affichage des signes arabes.
- `tests/e2e/bascule.spec.js`, `tests/e2e/defis-telephone.spec.js` et `tests/e2e/suivi-famille.spec.js` — textes arabes
  et parcours parent.
- `tests/e2e/retouches-enfant.spec.js`, `tests/e2e/retouches-parent.spec.js`, `tests/e2e/menu-commun.spec.js`,
  `tests/e2e/en-tetes.spec.js` et `tests/e2e/fiche-imprimable.spec.js` — tailles d’écran, débordements et mise en page.

**À regarder en vrai** : captures à 390 px en arabe, de droite à gauche, sur Missions, Habitudes, Jardin, Résultats,
Défis et les rubriques parent. Vérifier particulièrement les chiffres, les noms latins, les liens, les fenêtres et les
boutons en bas d’écran. Le test Playwright utilise Chrome ; il ne remplace pas un essai sur iOS/Safari ni sur la tablette
Android réellement utilisée.

## 3. Accessibilité

- `tests/e2e/contraste-missions.spec.js` — contraste WCAG des textes de mission selon les thèmes.
- `tests/e2e/barre.spec.js` et `tests/e2e/bascule.spec.js` — navigation clavier, état courant, focus et retour.
- `tests/e2e/suivi-famille.spec.js:871` — cible tactile de 48 px à 390 px, pour ce parcours.
- `tests/e2e/en-tetes.spec.js` — structure et comportement des en-têtes.

**À compléter manuellement** : naviguer au clavier dans chaque écran et fenêtre, vérifier le focus visible et l’ordre de
lecture, tester un lecteur d’écran sur français et arabe, et vérifier le zoom du navigateur. Les tests existants couvrent
des cas ciblés ; ils ne constituent pas un audit complet WCAG.

## 4. PWA, hors connexion et budgets

- `scripts/mesurer.mjs` contrôle après construction :
  - noyau précaché : **360 Ko gzip maximum** ;
  - images à la demande : **1 500 Ko au total maximum** ;
  - chaque image WebP : **30 Ko maximum**.
- `scripts/images.mjs` indique où ajouter les images noyau et celles à la demande.
- `tests/e2e/service-worker.spec.js`, `tests/e2e/mise-a-jour.spec.js` et `tests/e2e/bandeau-maj.spec.js` couvrent
  cache, installation et nouvelle version.

Commande pour mesurer le poids après une construction :

```text
npm run build
npm run taille
```

Essai manuel à compléter : première installation en ligne, réouverture hors connexion, écran avec une image jamais
chargée, puis mise à jour avec « Plus tard » et « Recharger ».

## Ordre suggéré

1. Lancer les tests E2E ciblés ci-dessus et noter les appareils/langues/cas non couverts.
2. Faire une passe visuelle à 390 px en français et en arabe ; vérifier séparément les appareils réels.
3. Faire les essais clavier, lecteur d’écran et PWA hors connexion.
4. Construire et vérifier les trois budgets de poids.
5. Si un défaut est trouvé, ajouter d’abord un test reproductible, puis corriger uniquement le parcours concerné.
6. Avant un commit, suivre la consigne du dépôt et exécuter `npm run verifier` une seule fois.
