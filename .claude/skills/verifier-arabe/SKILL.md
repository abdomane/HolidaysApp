---
name: verifier-arabe
description: Liste de contrôle bilingue (français et arabe, RTL) pour tout texte ou écran nouveau de l'application Mes vacances. À lancer avant de pousser.
disable-model-invocation: true
---

# Vérifier le français et l'arabe

La majorité des utilisateurs lit l'arabe. Avant de pousser un écran ou un texte neuf, passe cette liste et réponds point par point.

1. **Paires de textes** : chaque texte visible est `L('français', 'arabe')`. Cherche dans le diff les chaînes affichées qui n'ont qu'une langue.
2. **Accords et nombres** : féminin/masculin par `G(f, m)`, nombres par `N` et `pl`. Aucun accord écrit en dur.
3. **Registre** : « tu » ou « vous » selon `CLAUDE.md` (« Langue et ton »).
4. **Échappement** : toute valeur saisie passe par `esc()` avant `innerHTML`.
5. **Capture à 390 px de large**, en français puis en arabe (de droite à gauche). Vérifie : texte coupé, icônes ou flèches du mauvais côté, nombres mal placés, débordement horizontal.
6. **Test en arabe** : un test Playwright dans `tests/e2e/` couvre le nouvel écran en arabe. Ouvre la rubrique parent avec `espaceParent(page, 'rubrique')` ou `rubrique(page, id)`.
7. **`npm run textes`** passe (contrôle des textes).
8. **Traductions neuves** : liste-les, pour que le propriétaire les fasse relire par un arabophone. Ne les présente jamais comme validées.

Termine par un court bilan : ce qui est vérifié, ce qui ne l'est pas, et la liste des traductions à relire.
