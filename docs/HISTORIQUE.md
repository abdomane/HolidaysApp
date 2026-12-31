# Historique

Ancien « Où on en est » de `CLAUDE.md`, déplacé tel quel (état au 2026-12-22, PR 1 à 22). Ce n’est pas l’état actuel.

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

## Publication du 2026-12-25 (PR 71, version `d00e9ae`)

Tout ce qui était entré dans `dev` depuis la PR 48. Migrations 6 à 10 installées en production juste avant.

- PR 52 à 55 : navigation à cinq onglets, réponses aux récompenses, listes et malus modifiables depuis le téléphone,
  effacement d’un enfant en ligne.
- PR 56 : allègement. PR 57 : bilan sur le téléphone. PR 58 : chaque journée garde son objectif d’histoires.
- PR 59 à 61, 66 et 67 : plans de vacances depuis le téléphone (dates et noms, puis tâches, puis sourate).
- PR 62 et 64 : coefficient des malus (0 par défaut), habitude à 0 pièce.
- PR 63 : première page « enfant ou parent ».
- PR 65, 68 et 69 : missions faites repliées, « Mon objectif », mot du bonus.
- PR 70 : fiche à imprimer en noir et blanc, « Créer un plan » et « Imprimer » sur la même ligne.

## Publications des 27 et 28 décembre 2026 (PR 82, 85, 87 et 92, version `012f401`)

- PR 76 : sortie de Firebase, une seule base, grande famille. PR 77 : inviter un parent. PR 78 : compte et
  confidentialité.
- PR 79 et 84 : le nom Zahrati. PR 83 : l'adresse `zahrati.app`. PR 81 : même menu sur la tablette et le téléphone.
- PR 88 : défi sur une mission. PR 89 à 91 : plusieurs groupes, défis créés sur le téléphone des parents.

Entrés dans `dev` ensuite, pas encore publiés au 2026-12-31 : PR 93 (fenêtre unique), 94 (code parent), 95 et 96
(bascule, sourate dans le Jardin), 97 (demandes de tous les enfants, badges des sourates, noyau allégé), 98 à 100
(textes, bande commune, choix de la langue).
