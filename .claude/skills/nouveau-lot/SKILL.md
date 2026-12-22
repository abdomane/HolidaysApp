---
name: nouveau-lot
description: Démarre un lot ou un correctif du projet Mes vacances dans l'ordre voulu (branche, test qui échoue, code, vérification, commit). Argument : nom du lot, par exemple L5.
disable-model-invocation: true
argument-hint: <nom du lot ou du correctif>
---

# Nouveau lot : $ARGUMENTS

Suis cet ordre, sans en sauter.

1. **Lire** `docs/PHASE-0-AUDIT.md` et `docs/ORGANISATION-DU-REPO.md` pour le lot, et la section « Règles métier » de `CLAUDE.md`. Si une règle te paraît fausse, signale-la et demande : ne la corrige pas en silence.
2. **Branche** depuis `main` à jour : `feature/…`, `fix/…`, `chore/…` ou `docs/…`.
3. **Test d'abord** : ajoute un test qui échoue pour ce qui change. Lance seulement les fichiers concernés : `npx playwright test tests/e2e/<fichier>`.
4. **Code**, selon les règles de `CLAUDE.md` (« Façon de travailler » : longueur des lignes, `core/` pur).
5. **Textes neufs** : lance `/verifier-arabe`.
6. **Vérification complète, une seule fois** : `npm run verifier` (environ 2 minutes). Lis les échecs en entier.
7. **Commit** au format Conventional Commits (`feat:`, `fix:`, `refactor:`, `test:`, `docs:`, `chore:`).
8. **Push, PR, fusion, CI** : suis `CLAUDE.md` (« Façon de travailler », dont « GitHub : un chemin par usage »). Rien ne part sans demande explicite du propriétaire.
9. Quand le lot est publié, propose la mise à jour de « Où on en est » avec `/point-etat`.
