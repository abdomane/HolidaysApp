# 0006 — zahrati.app, sur Cloudflare Pages

**Statut** : accepté par le propriétaire le 2026-12-27. Remplace [0002](0002-hebergement.md).

**Décision** : `main` est publiée à `https://zahrati.app/` (Cloudflare Pages, projet `zahrati`). Le domaine est acheté chez
Cloudflare, dans le compte de la version d'essai.

**Pourquoi maintenant** : les données des tablettes sont rattachées à l'adresse. Avec un domaine à nous, un prochain
changement d'hébergeur ne déplacera plus aucune donnée. Seules quelques tablettes de la famille sont à déménager.

**Conséquences** :

- le domaine doit rester renouvelé : sans lui, les tablettes perdent l'accès à l'application ;
- l'ancienne adresse reste publiée après la nouvelle. Avec un enfant, elle explique aux parents comment emporter les
  données ; sans enfant, elle mène à `zahrati.app` ;
- les fonctions du serveur acceptent les deux adresses. Les liens reçus par e-mail mènent à la nouvelle ;
- quand toutes les tablettes auront déménagé : retirer `ANCIENNE` (`projets.js`), l'ancienne origine
  (`relier-tablette/traiter.js`), `demenagement.js` et la tâche `ancienne-adresse` (`deploy.yml`).
