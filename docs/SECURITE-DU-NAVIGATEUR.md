# La politique de sécurité du navigateur (CSP)

Une seconde barrière, derrière `esc()` : même si un texte piégé arrivait dans la page, le navigateur refuserait de
l'exécuter. La seule source est [`scripts/entetes.mjs`](../scripts/entetes.mjs). La construction en tire
`dist/_headers`, lu par Cloudflare Pages ; le serveur local (`scripts/serveur.mjs`) et les tests relisent ce fichier.

## Ce qui est refusé

- les scripts écrits dans la page, les attributs `onclick` et semblables, `eval` ;
- les scripts, styles, images et polices d'un autre site ;
- toute demande réseau hors de ces adresses : l'application elle-même, sa base Supabase (production pour `main`, test
  pour `dev`) et `api.mymemory.translated.net` (traduction) ;
- les extensions (`object`), le changement d'adresse de base, un formulaire envoyé ailleurs ;
- l'affichage de l'application dans un cadre d'un autre site (`frame-ancestors 'none'` et `X-Frame-Options: DENY`).

## Ce qui reste ouvert

- Les attributs `style` et les balises `<style>` sont permis : un texte piégé pourrait encore déformer ou masquer
  l'écran, sans pouvoir rien envoyer ailleurs par une image ou une police.
- La politique ne contrôle pas les liens ni les redirections : du HTML piégé pourrait proposer ou provoquer un départ
  vers un autre site.
- La session du parent reste gardée dans le navigateur : la politique rend son vol plus difficile, elle ne change pas
  l'endroit où elle est.
- L'ancienne adresse (GitHub Pages) ignore `_headers` : elle n'a aucune de ces protections.
- Une extension installée dans le navigateur passe outre.

## Sur une tablette déjà installée

Les pages gardées par le service worker portent les en-têtes reçus à leur installation. À la première ouverture après
la publication, la tablette affiche encore l'ancienne version, sans protection, et installe la nouvelle en fond. La
protection commence au rechargement suivant (bandeau « Recharger », ou prochaine ouverture), puis vaut aussi hors
connexion. Changer la politique change le nom du cache : les tablettes la reprennent.

## Ajouter une adresse

1. Dans `scripts/entetes.mjs`, ajoute l'adresse à la ligne utile : `connect-src` pour une demande réseau, `img-src`
   pour une image, `script-src` pour un script (à éviter).
2. Mets à jour la liste attendue dans `tests/e2e/securite.spec.js`.
3. `npx playwright test securite`, puis le test de l'écran concerné.

Un test du navigateur échoue au premier refus : il prend `test` dans `tests/support/test.js`. En dehors des tests, la
console du navigateur nomme la règle et l'adresse refusée.

Les réglages de Cloudflare qui ajoutent un script à la page sont soumis à la même règle : « Web Analytics » serait
refusé, et « Rocket Loader » ne doit pas être activé. Le masquage des adresses e-mail, déjà actif sur `zahrati.app`,
passe : son script vient de la même adresse.

## Revenir en arrière vite

Si un écran se bloque après une publication :

1. **Tout de suite, dans Cloudflare** : Workers & Pages → projet `zahrati` → Deployments → menu « ⋯ » du déploiement
   précédent → « Rollback to this deployment ». Sur la tablette, ouvre l'application, ferme-la, puis rouvre-la.
2. **Ensuite, dans le dépôt**, sinon la publication suivante ramène le problème : élargis la règle dans
   `scripts/entetes.mjs`. En dernier recours, renomme l'en-tête `Content-Security-Policy` en
   `Content-Security-Policy-Report-Only` : le navigateur signale sans bloquer. Les tests de `securite.spec.js` sont
   alors à adapter, sinon la publication est refusée.
