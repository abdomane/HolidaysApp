# Conception de sécurité : suivi parent sur Supabase

**Brouillon du 2026-12-22, à valider par le propriétaire avant tout code.** Aucune clé ni mot de passe ici. Les
décisions à prendre sont rassemblées à la fin.

## Le principe

- La **tablette de l'enfant reste la source**. Elle envoie une **copie** de son enfant à chaque enregistrement.
- Le parent **lit** les copies. Pour valider, il envoie une **demande** ; la tablette l'applique avec les fonctions
  actuelles. Aucune règle d'étoiles ne change.
- Seuls les parents ont un compte. La tablette a une identité technique, sans e-mail ni nom d'enfant.
- La clé « publishable » de l'application est publique : **la sécurité repose entièrement sur les règles de la base**.

## 1. Comptes parents

**Contrainte vérifiée** : l'envoi d'e-mails intégré à Supabase ne livre qu'aux membres de ton équipe Supabase, à
2 messages par heure, et n'est pas prévu pour la production. L'autre parent ne recevrait rien.

| Option                                     | Pour                                           | Contre                                             |
| ------------------------------------------ | ---------------------------------------------- | -------------------------------------------------- |
| **A. E-mail et mot de passe** (recommandé) | aucun e-mail à envoyer si tu crées les comptes | mot de passe oublié : à réinitialiser par toi      |
| B. Lien reçu par e-mail                    | pas de mot de passe                            | impossible sans brancher un service d'envoi (SMTP) |

**Inscription publique : la fermer** sur les deux projets. Elle est ouverte aujourd'hui. Tu crées les deux comptes
à la main dans le tableau de bord (à vérifier sur le projet de test). N'ajoute pas l'autre parent à ton équipe
Supabase : cela lui donnerait les droits d'administration.

**Tentatives** : Supabase limite par adresse IP (connexion : 150 essais par 5 minutes, échecs compris). C'est
large : prends un mot de passe long, généré par un gestionnaire de mots de passe. Le refus des mots de passe déjà
divulgués est réservé à l'offre payante.

**Tes comptes d'administration** (GitHub et Supabase) donnent accès à tout : active la double authentification.

## 2. Famille et rôles

| Action                                             | Parent « propriétaire » | Autre parent                           |
| -------------------------------------------------- | ----------------------- | -------------------------------------- |
| Voir les enfants, envoyer des demandes             | oui                     | oui                                    |
| Relier ou retirer une tablette                     | oui                     | oui (en cas de vol, il faut agir vite) |
| Inviter ou retirer un parent, supprimer la famille | oui                     | non                                    |

**Inviter l'autre parent** :

- **Maintenant (recommandé)** : tu crées son compte et tu le rattaches à la famille à la main. Aucun code à écrire.
- **Avant d'ouvrir à d'autres familles** : un code à usage unique créé dans l'application, valable 24 heures.

## 3. Règles d'accès par ligne (RLS)

La **RLS** est un filtre posé dans la base : chaque demande ne voit que les lignes qu'une règle autorise. Sans
règle, rien n'est visible. Une table **sans** RLS peut être lue avec la clé publique : ce ne doit jamais arriver.

| Table                   | Contenu                                    | Qui lit                                | Qui écrit                |
| ----------------------- | ------------------------------------------ | -------------------------------------- | ------------------------ |
| `familles`              | famille, consentement (date et version)    | ses parents                            | propriétaire             |
| `membres` (les parents) | qui est parent, et son rôle                | les parents de la famille              | propriétaire             |
| `invitations`           | codes (empreinte seulement), expiration    | personne en direct                     | fonctions du serveur     |
| `appareils`             | tablettes, enfants reliés, date de retrait | les parents ; la tablette, sa ligne    | parents (retrait)        |
| `copies`                | la copie de chaque enfant                  | les parents ; la tablette, ses enfants | la tablette, ses enfants |
| `demandes`              | validations des parents                    | les parents ; la tablette, les siennes | voir ci-dessous          |

Demandes : un parent crée et peut annuler tant qu'elle attend ; la tablette ne peut changer que son **statut**.

Un test **pgTAP** (test écrit dans la base elle-même) par règle, lancé par la CI avant toute publication :

1. Toutes les tables ont la RLS activée.
2. Sans connexion, aucune lecture ni écriture.
3. Un compte sans famille ne voit rien et ne crée rien.
4. Un parent de la famille A ne voit ni ne modifie rien de la famille B.
5. Un parent non propriétaire ne peut ni inviter, ni retirer un parent, ni supprimer la famille.
6. Un parent ne peut pas écrire dans `copies`.
7. Une tablette n'écrit que la copie de ses enfants, et ne lit ni le frère ou la sœur non relié, ni les parents.
8. Une tablette ne peut pas créer de demande, ni en modifier autre chose que le statut.
9. Une tablette retirée ne lit et n'écrit plus rien, immédiatement.
10. Une invitation expirée ou déjà utilisée est refusée.
11. Une copie trop grosse est refusée.
12. Supprimer une famille efface toutes ses lignes.

## 4. Relier la tablette d'un enfant (le point le plus sensible)

Supabase propose des « sessions anonymes », mais elles **ne fonctionnent que si l'inscription est ouverte**
(vérifié dans son code source). D'où trois options :

| Option                                                      | Principe                                                         | Risques                                                                                                |
| ----------------------------------------------------------- | ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| A. Session anonyme, inscription ouverte                     | peu de code                                                      | n'importe qui peut créer des comptes vides, et remplir la base ; une seule règle oubliée et ils lisent |
| **B. Fonction du serveur, inscription fermée** (recommandé) | la fonction crée le compte de la tablette contre un code valable | une fonction à écrire et tester ; elle utilise la clé secrète, côté serveur seulement                  |
| C. Jeton fait maison, sans compte                           | tout passe par des fonctions                                     | la RLS ne protège plus la tablette : toute la sécurité est dans notre code                             |

**À essayer d'abord sur le projet de test** : que la fonction peut bien créer un compte quand l'inscription est
fermée. La fonction a ses propres tests, en plus des tests de la base.

**Déroulé avec l'option B**

1. Le parent, sur son téléphone, choisit « Relier une tablette » et les enfants concernés.
2. Un code aléatoire, trop long pour être deviné, s'affiche en QR : **usage unique, 10 minutes**. La base n'en
   garde que l'empreinte.
3. La tablette le lit et appelle la fonction, qui vérifie le code, crée son compte technique et le brûle.
4. Le parent voit la tablette dans sa liste, avec la date du dernier envoi.

Une seule tablette active par enfant : en relier une nouvelle retire l'ancienne pour cet enfant. Le code voyage
après le `#` de l'adresse, qui n'est pas envoyé aux serveurs.

**Retrait** : le parent retire la tablette ; chaque règle vérifie ce retrait, qui agit donc tout de suite.

**Si une tablette est volée**

- Le voleur voit ce que la tablette contient déjà, et le code parent y est enregistré en clair (F-10).
- En ligne, jusqu'au retrait : il peut lire les demandes en attente et écrire une fausse copie **de ses enfants
  seulement**. Il ne voit ni les autres enfants, ni les comptes parents, et ne peut rien valider à distance.
- Une copie vient donc d'un appareil qu'on ne contrôle pas : le téléphone du parent la vérifie (forme, taille) et
  échappe tous ses textes avant de l'afficher.

**Règle** : on ne se connecte jamais avec un compte parent sur une tablette d'enfant ; l'application le refuse.

## 5. Les demandes du parent

Une demande porte : un identifiant unique créé par le téléphone, l'enfant, le type (valider ou refuser une
habitude, une bonne action ou une conversion), la ligne visée, le nombre de pièces, la date et l'expiration.

| Risque                                               | Protection                                                                      |
| ---------------------------------------------------- | ------------------------------------------------------------------------------- |
| Demande envoyée deux fois (réseau)                   | même identifiant : la base n'en garde qu'une                                    |
| Les deux parents valident la même ligne              | une seule demande en attente par ligne ; le second voit « déjà fait »           |
| Déjà validé sur la tablette, ou décoché par l'enfant | les fonctions actuelles ne trouvent plus la ligne : statut « déjà traitée »     |
| Appliquée, mais statut non renvoyé                   | la tablette garde la liste des identifiants appliqués                           |
| Demande très ancienne                                | **expire après 7 jours**                                                        |
| Valeur anormale                                      | la tablette revérifie tout : 1 à 20 pièces, solde suffisant pour une conversion |

La validation prend effet **à la prochaine ouverture de l'application sur la tablette**. Le téléphone affiche donc
« en attente » jusque-là.

## 6. Données

**Copié** : pour chaque enfant relié, sa fiche (prénom ou surnom, genre, thème), ses plans et ses journées, ses
étoiles, récompenses, pièces, bonnes actions et habitudes, ses malus et les défis auxquels il participe.

**Jamais copié** : le code parent, la clé et l'adresse Firebase, les copies de secours, les autres enfants de la
tablette, aucune clé ni mot de passe.

**À décider** : la fiche contient des textes libres (titres d'histoires, notes) qui, avec Firebase, ne quittent pas
la tablette aujourd'hui. La note RGPD devra les citer si on les copie.

**Taille** (offre gratuite : 500 Mo de base, 5 Go de trafic par mois). Une copie par enfant, **remplacée** à chaque
envoi. Les jeux de test font 0,5 à 2 Ko ; un plan bien rempli est estimé à quelques dizaines de Ko, et le pire cas
théorique (3000 lignes de pièces) à environ 500 Ko. Limite proposée : 1 Mo par copie. Le téléphone ne retélécharge
une copie que si sa date a changé.

**Supprimer une famille** : une seule action du propriétaire efface copies, demandes, appareils, invitations et
membres ; puis les comptes (parents et tablettes) sont supprimés par une fonction du serveur.

**Adresse partagée** : toutes les pages de `abdomane.github.io` partagent le même stockage du navigateur, donc la
session du parent. Ne publie sous ce compte aucun autre site qui charge du code de tiers.

## 7. Sauvegardes avec l'offre gratuite

**Vérifié dans la documentation Supabase (2026-12-22)** :

- aucune sauvegarde automatique en offre gratuite (7 jours en offre Pro) ;
- Supabase recommande un export régulier avec `supabase db dump`, gardé ailleurs ;
- un projet gratuit est mis en pause après une semaine de faible activité.

**Non vérifié** : si cet export contient les comptes (probablement pas par défaut) ; s'il demande Docker (installé
sur ce poste, pas l'outil `supabase`). Aucune restauration n'a été essayée.

**Plan de secours** (recommandé pour la phase familiale) : la tablette reste la source. Si la base est perdue, on
recrée la structure à partir du dépôt, les deux comptes à la main, on relie les tablettes et elles renvoient leurs
copies. Seules les demandes en attente sont perdues. **La copie en ligne n'est pas une sauvegarde de la tablette**
tant qu'on ne sait pas la restaurer : garde la sauvegarde en texte actuelle.

## Décisions à prendre

| N°  | Question                                   | Recommandation                                                                      |
| --- | ------------------------------------------ | ----------------------------------------------------------------------------------- |
| 1   | Connexion des parents                      | e-mail et mot de passe                                                              |
| 2   | Inscription publique                       | fermée sur les deux projets, dès maintenant                                         |
| 3   | Comptes et famille                         | créés à la main pour la phase familiale                                             |
| 4   | Droits du second parent                    | tout sauf gérer les parents et supprimer la famille                                 |
| 5   | Appairage                                  | option B (fonction du serveur)                                                      |
| 6   | Code d'appairage                           | usage unique, 10 minutes                                                            |
| 7   | Expiration d'une demande                   | 7 jours                                                                             |
| 8   | Textes libres dans la copie                | les copier, et compléter la note RGPD                                               |
| 9   | Demandes de récompenses à distance         | pas dans la livraison 2 (non prévu au plan)                                         |
| 10  | Sauvegardes                                | plan de secours maintenant ; offre Pro ou export avant d'ouvrir à d'autres familles |
| 11  | Service d'envoi d'e-mails                  | pas maintenant ; obligatoire avant d'ouvrir à d'autres familles                     |
| 12  | Double authentification GitHub et Supabase | l'activer                                                                           |
