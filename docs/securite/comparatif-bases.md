# Comparatif des bases de données

Demandé par le propriétaire le 2026-12-26 : **valider d'abord toutes les fonctions, choisir ensuite une solution qui peut
grandir**. Prix et limites lus le 2026-12-26 sur les pages officielles, liées dans le tableau. C'est une comparaison de
documentation : aucun essai de vitesse n'a été fait.

## Ce dont l'application a besoin

Comptes de parents, droits par famille vérifiés **dans la base**, petites fonctions serveur, données dans l'Union
européenne, coût nul pendant les essais, et une sortie possible sans tout réécrire.

## Les solutions

| Solution                     | Gratuit                                                                | Premier prix                      | Travail pour changer                        | Avis                                         |
| ---------------------------- | ---------------------------------------------------------------------- | --------------------------------- | ------------------------------------------- | -------------------------------------------- |
| **[Supabase][sup]** (actuel) | 500 Mo, 5 Go sortants par mois, 50 000 comptes, 2 projets              | 25 $ par mois, sauvegarde 7 jours | aucun                                       | **le garder**                                |
| [Supabase chez soi][self]    | logiciel gratuit ; serveur de 4 Go de mémoire au minimum, 8 conseillés | location du serveur               | faible : même base, mêmes droits            | sortie de secours ; tout est à surveiller    |
| [Neon][neon]                 | 1 Go par projet, 5 Go sortants, 100 heures de calcul                   | à l'usage                         | moyen : comptes et fonctions à refaire      | bon plan B pour la base seule                |
| [Nhost][nhost]               | 1 Go, 5 Go sortants, 1 projet, pause après 1 semaine                   | 25 $ par mois                     | élevé : autre façon d'appeler la base       | même prix, sans avantage                     |
| [Appwrite][app]              | pause après 7 jours sans activité **dans sa console**                  | non relevé                        | élevé : droits à réécrire                   | à éviter : une appli utilisée peut s'arrêter |
| [Firebase Firestore][fire]   | 1 Go, 10 Go sortants, 20 000 écritures par jour                        | à l'usage                         | élevé : tout à réécrire                     | non : on en sort                             |
| [Cloudflare D1][d1]          | 5 Go, 100 000 lignes écrites par jour                                  | à l'usage                         | très élevé : ni comptes ni droits par ligne | non                                          |

## Recommandation

**Rester sur Supabase, en gratuit, le temps de valider.** Les tables, les droits et leurs tests existent, et la base est
un PostgreSQL ordinaire : elle peut partir ailleurs. Changer maintenant coûterait plus de travail que toute la bêta.

L'offre gratuite a deux trous :

1. **Pas de sauvegarde automatique.** Parade gratuite : un export chaque semaine sur l'ordinateur du propriétaire, dans
   un fichier chiffré, jamais dans le dépôt, avec une restauration essayée une fois. La tablette garde aussi ses données.
2. **Pause possible si la base sert trop peu pendant 7 jours.** L'usage quotidien des enfants aide à l'éviter ; Supabase
   prévient par e-mail environ une semaine avant, et un projet en pause se relance pendant un an.

## Quand passer à l'offre payante

Au premier de ces signes, pas avant :

- la base dépasse 350 Mo, ou le trafic 3,5 Go par mois (70 % des limites) ;
- Supabase annonce une pause ;
- la bêta dépasse 10 familles, ou une famille paie ;
- un export hebdomadaire est oublié deux fois.

La base n'a pas encore été mesurée avec dix familles. À faire pendant les essais : taille d'une copie, trafic par tablette
et par jour, puis calcul pour 10, 100 et 1 000 familles. Ce sont ces chiffres qui serviront au choix définitif.

## E-mails gratuits

| Service                           | Gratuit                              | Sans nom de domaine à soi                                                           |
| --------------------------------- | ------------------------------------ | ----------------------------------------------------------------------------------- |
| **Compte Gmail dédié**, par SMTP  | 500 e-mails par jour ([limites][gl]) | **oui** ; demande la double authentification et un [mot de passe d'application][ga] |
| [Brevo][brevo]                    | 300 par jour                         | adresse remplacée ou risque de rejet, selon son aide en ligne                       |
| [Resend][resend]                  | oui                                  | non : seulement vers sa propre adresse                                              |
| [Envoi intégré de Supabase][smtp] | 2 par heure                          | seulement vers l'équipe du projet                                                   |

**Recommandation** : un compte Gmail créé pour l'application. Il est gratuit et sert aussi d'adresse de contact. Google
déconseille les mots de passe d'application quand une autre connexion existe : ce compte ne doit donc servir qu'à cela.
À essayer sur le projet de test avant tout. Avec un nom de domaine plus tard, passer à Brevo.

[sup]: https://supabase.com/pricing
[self]: https://supabase.com/docs/guides/self-hosting/docker
[neon]: https://neon.com/pricing
[nhost]: https://nhost.io/pricing
[app]: https://appwrite.io/changelog/entry/2026-02-20-1
[fire]: https://firebase.google.com/pricing
[d1]: https://developers.cloudflare.com/d1/platform/pricing/
[gl]: https://support.google.com/mail/answer/22839?hl=en
[ga]: https://support.google.com/accounts/answer/185833?hl=en
[brevo]: https://www.brevo.com/pricing/
[resend]: https://resend.com/docs/knowledge-base/403-error-resend-dev-domain
[smtp]: https://supabase.com/docs/guides/auth/auth-smtp
