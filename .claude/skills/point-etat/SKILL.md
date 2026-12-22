---
name: point-etat
description: Propose le texte à jour de la section « Où on en est » de CLAUDE.md et de la note d'état de la mémoire, à partir de git et de la CI. N'écrit rien à la place du propriétaire.
disable-model-invocation: true
---

# Point d'état

Tu **proposes** un texte. Tu n'écris dans aucun fichier (ni `CLAUDE.md`, ni la mémoire) : le propriétaire décide et colle, ou te dit explicitement d'appliquer.

1. **Lire** la section « Où on en est » de `CLAUDE.md` : elle donne le dernier `main` et la dernière PR connus.
2. **Vérifier l'historique** : `git fetch origin`, puis `git log --oneline --first-parent <dernier main connu>..origin/main`. Ne devine rien : une PR absente du journal n'est pas publiée.
3. **Lire la CI** par l'API publique de GitHub (voir « GitHub : un chemin par usage » dans `CLAUDE.md`) : le run « Publication » de chaque fusion nouvelle doit être en `success`. Dis-le clairement s'il ne l'est pas ou s'il n'a pas pu être lu.
4. **Lire les PR nouvelles** (titre et description) pour décrire ce qu'elles font, sans inventer. Une règle métier qui change se signale, elle ne se résume pas en silence.
5. **Proposer**, dans la réponse :
   - la ligne d'en-tête (`main = <sha>, PR 1 à <n>`) et les phrases à ajouter à « Où on en est » ;
   - les changements à reporter dans la note `feuille-de-route-et-etat` de la mémoire (elle renvoie à `CLAUDE.md` pour l'état publié : n'y recopie pas la liste des PR) ;
   - ce qui reste non vérifié (essai sur tablette, relecture par un arabophone).

Reste court : une PR, une phrase.
