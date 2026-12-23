# Changer le décor de toutes les tablettes

L'administrateur (le propriétaire de l'application) choisit le décor, ses dates et sa photo depuis une page web. Aucune
version à publier : les tablettes lisent le changement à leur ouverture, ou en une heure environ si l'application est
déjà ouverte.

| Version          | Page de l'administrateur                        | Base              |
| ---------------- | ----------------------------------------------- | ----------------- |
| Essai (`dev`)    | `https://dev.holidaysapp-dev.pages.dev/admin/`  | `HolidaysApp-TST` |
| Tablettes (main) | `https://abdomane.github.io/HolidaysApp/admin/` | `HolidaysApp-PRD` |

## Une seule fois par projet

🧑 le propriétaire, 🤖 Claude après accord. D'abord le projet de test, puis la production.

- [x] 🤖 Installer la migration `20261223000005_decors.sql` (projet de test).
- [x] 🧑 « SQL Editor » : `supabase/outils/nommer-administrateur.sql`, avec l'adresse de ton compte (projet de test).
- [x] 🧑 Essayer : changer un décor sur la page, puis ouvrir la version d'essai.
- [x] 🤖 puis 🧑 La migration et l'administrateur, sur la production.
- [ ] 🧑 Essayer sur la production, une fois la page publiée (fusion de `dev` dans `main`).

## Ce que la page permet

- Ajouter un décor, changer ses textes (français et arabe), ses dates, ses couleurs, ses trois dessins et sa photo.
- Le désactiver, ou revenir au décor livré avec l'application.
- **Jamais de photo d'enfant** : l'image est visible par tout le monde sur Internet.

À dates communes, un décor réglé en ligne passe devant ceux de l'application, et le plus court devant les autres (un
Aïd pendant l'été). Le parent garde le dernier mot sur sa tablette : « Automatique », « Aucun » ou un décor précis.

## Comment ça marche

- Table `decors`, 20 décors lus au plus. Seul un compte de `private.administrateurs` y écrit, et la base le vérifie à
  chaque demande. Être propriétaire d'une famille ne suffit pas.
- Une tablette qui a au moins un enfant, même non reliée, appelle la seule fonction ouverte à tous, `decors_publies`. Elle n'envoie rien sur
  l'enfant : seulement l'empreinte des décors qu'elle a déjà.
- Sans réseau, elle garde les derniers décors reçus (`mesVacances.decors`), sinon ceux de `src/data/periodes.js`.
- La photo est réduite dans le navigateur (640 × 360, 80 000 caractères au plus) et rangée dans la ligne.
- La page (`src/admin/`) est construite à part : ni dans le noyau, ni gardée hors connexion. Sa session disparaît avec
  l'onglet.
