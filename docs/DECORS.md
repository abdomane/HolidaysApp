# Changer le décor de toutes les tablettes

L'administrateur (le propriétaire de l'application) choisit le décor, ses dates et sa photo depuis une page web. Aucune
version à publier : les tablettes lisent le changement à leur ouverture, ou en une heure environ si l'application est
déjà ouverte.

| Version          | Page de l'administrateur                       | Base              |
| ---------------- | ---------------------------------------------- | ----------------- |
| Essai (`dev`)    | `https://dev.holidaysapp-dev.pages.dev/admin/` | `HolidaysApp-TST` |
| Tablettes (main) | `https://zahrati.app/admin/`                   | `HolidaysApp-PRD` |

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

## Connexion en deux étapes

Après le mot de passe, la page demande le code à 6 chiffres d'une application d'authentification (Google Authenticator,
par exemple). Tout code d'un appareil enregistré convient. « Mes appareils » montre la liste, en ajoute et en retire,
jamais le dernier. **Il en faut deux** : un seul, perdu, ferme la page.

La base l'exige elle-même (migration 18) : une session ouverte au mot de passe seul ne lit et n'écrit ni les décors, ni
le suivi de l'effacement, ni les erreurs. L'ordre d'installation est dans
[MISE-EN-PRODUCTION.md](MISE-EN-PRODUCTION.md), « Migration 18 ».

| Avec le mot de passe seul, quelqu'un peut…    | Aucun appareil enregistré  | Un appareil au moins       |
| --------------------------------------------- | -------------------------- | -------------------------- |
| lire ou changer ce que la page règle          | non, après la migration    | non, après la migration    |
| enregistrer **son** appareil, puis tout faire | **oui**                    | non, Supabase refuse       |
| retirer un appareil, changer le mot de passe  | sans objet, oui            | non, Supabase refuse       |
| supprimer le compte administrateur            | non                        | non                        |
| lire et régler la famille de ce compte        | oui                        | oui : le téléphone le fait |
| inviter une nouvelle famille                  | non, après la migration 19 | non, après la migration 19 |

La deuxième ligne est le risque qui reste : tant qu'aucun appareil n'est enregistré, le premier qui a le mot de passe peut
enregistrer le sien, même sans passer par la page. Il faut donc enregistrer le premier appareil **dès que la page est
publiée**, puis regarder que la liste ne montre que les tiens. Si la page demande un code dès la toute première fois,
quelqu'un est passé avant : suis « Les deux perdus », plus bas, en changeant le mot de passe.

Une protection de plus, facultative, une fois les deux appareils enregistrés : dans Supabase, « Authentication », réglages
« Multi-Factor », « TOTP », n'autoriser que la vérification. Plus personne n'enregistre d'appareil, toi compris : il faut
rouvrir ce réglage avant d'en ajouter un. Ne le mets pas sur « désactivé » : la page ne s'ouvrirait plus.

Contrôlé le 2027-01-01 avec le vrai service d'authentification de Supabase (v2.199.0), sur une base locale et un compte
inventé. Les projets en ligne peuvent avoir une autre version : l'essai sur le projet de test le confirmera.

### Un compte à part pour la page

Décidé par le propriétaire le 2027-01-01.

Supabase a deux effets sur un compte qui a un appareil enregistré, et aucun réglage pour les éviter :

- chaque code validé sur la page **ferme les sessions ouvertes au mot de passe seul** du même compte. Le téléphone du
  parent redemande donc le mot de passe, dans l'heure, après **chaque** visite de la page ;
- « Changer le mot de passe » et « Mot de passe oublié » échouent sur le téléphone, qui n'a pas de code.

Avec une autre adresse pour la page, le téléphone n'est jamais touché. 🧑 Pour chaque projet :

1. Supabase, « Authentication » > « Users » > « Add user » > « Create new user » : une autre adresse, un mot de passe long
   et différent, confirmation automatique cochée. Ce compte n'a pas de famille : c'est voulu.
2. « SQL Editor » : `supabase/outils/nommer-administrateur.sql`, avec cette adresse.
3. Enregistrer ses deux appareils sur la page.
4. Retirer le droit à l'ancien compte (même fichier, dernière ligne). **Ne pas l'oublier** : administrateur sans appareil,
   il garderait la porte de la deuxième ligne du tableau. « Inviter une nouvelle famille » quitte alors son téléphone :
   c'est la page qui invite, une fois la migration 19 installée
   ([conception-inviter-famille.md](securite/conception-inviter-famille.md)).

### Appareils perdus

**Un seul appareil perdu** : entrer avec l'autre, « Mes appareils », retirer le perdu, en enregistrer un nouveau.

**Les deux perdus** : par le compte Supabase, qui a sa propre double authentification. 🧑 Dans le bon projet :

1. « Authentication » > « Users » > le compte de la page > « Remove MFA factors ». Le mot de passe suffit de nouveau : fais
   la suite tout de suite.
2. Appareils **volés**, ou doute sur le mot de passe : le changer maintenant, avec « Send password recovery » au même
   endroit. Une fois un appareil enregistré, ce lien ne marche plus.
3. Ouvrir la page et enregistrer deux appareils.

Si ce bouton manque, « SQL Editor » fait la même chose et ferme les sessions. Remplace l'adresse dans l'éditeur seulement :

```sql
delete from auth.sessions where user_id = (select id from auth.users where email = 'REMPLACE_PAR_TON_ADRESSE');
delete from auth.mfa_factors where user_id = (select id from auth.users where email = 'REMPLACE_PAR_TON_ADRESSE');
```

Garde donc les codes de secours du compte **Supabase** hors de ces deux appareils : c'est lui, la dernière clé.

## Comment ça marche

- Table `decors`, 20 décors lus au plus. Seul un compte de `private.administrateurs` y écrit, avec un code vérifié
  (`private.administrateur_confirme()`), et la base le vérifie à chaque demande. Être propriétaire d'une famille ne suffit pas.
- Une tablette qui a au moins un enfant, même non reliée, appelle une fonction ouverte à tous, `decors_publies`. Elle n'envoie rien sur
  l'enfant : seulement l'empreinte des décors qu'elle a déjà.
- Sans réseau, elle garde les derniers décors reçus (`mesVacances.decors`), sinon ceux de `src/data/periodes.js`.
- La photo est réduite dans le navigateur (640 × 360, 80 000 caractères au plus) et rangée dans la ligne.
- La page (`src/admin/`) est construite à part : ni dans le noyau, ni gardée hors connexion. Sa session disparaît avec
  l'onglet.
