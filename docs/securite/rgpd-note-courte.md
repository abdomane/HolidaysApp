# Données personnelles : note courte

> **État au 2026-12-31**, ajouté sans toucher au texte ni aux cases. Les comptes parents sont codés et publiés.
> L'application n'envoie plus rien à Firebase depuis la sortie décidée le 2026-12-26
> ([ADR 0005](../adr/0005-une-seule-base.md)) ; la suppression du projet Firebase est à confirmer par le propriétaire. La
> migration 14 (supprimer son compte) est en production d'après les notes du projet, à contrôler.

**Note du 2026-12-22, choix validés par le propriétaire.** Elle prépare les comptes parents (Supabase), qui ne sont
pas encore codés. Ce n'est pas un avis juridique.

**La copie d'un enfant**, envoyée en ligne à chaque enregistrement de sa tablette, contient son **prénom ou surnom**
et les **textes libres** (titres d'histoires, notes, noms des tâches). Avec Firebase seul, ces textes libres ne
quittaient pas la tablette.

Les **listes** (récompenses, habitudes, bonnes actions) ont aussi leur propre table, `reglages`, que la tablette et les
parents modifient tous les deux. Elle garde le nom, le prix, la date et l'appareil du dernier changement, ainsi que le
compte qui l'a fait. Un élément supprimé y reste, désactivé, jusqu'à l'effacement de l'enfant ou de la famille.

Les **plans de vacances** sont dans la même table, une ligne par plan : son nom en français et en arabe, ses dates,
ses tâches (libres comprises), la sourate à mémoriser, les sourates à réviser et le planning. Ni journée faite, ni
récitation, ni étoile : elles ne sont que dans la copie. Un plan retiré n'y garde que ses dates.

## Données prévues

| Qui     | Données                                                                                          | Remarque                                  |
| ------- | ------------------------------------------------------------------------------------------------ | ----------------------------------------- |
| Enfant  | prénom ou surnom, genre, thème                                                                   | un surnom suffit                          |
| Enfant  | avancement : jours, missions, habitudes, récitations, étoiles, pièces, récompenses, malus, défis | suit le comportement de l'enfant          |
| Famille | noms saisis par le parent : plans, tâches, récompenses, bonnes actions, malus                    | texte libre, peut contenir n'importe quoi |
| Parent  | adresse e-mail et mot de passe (géré par Supabase Auth)                                          | seul le parent a un compte                |

**Jamais stocké :** e-mail ou compte d'enfant, nom de famille, date de naissance, photo, position. Le code PIN reste
sur la tablette.

## Caractère religieux et mineurs

Les sourates mémorisées et le Juz Amma peuvent révéler des convictions religieuses : c'est une **donnée sensible**
(RGPD, article 9). Les enfants sont mineurs (en France, l'accord d'un parent est requis avant 15 ans).

## Consentement du parent

- Demandé à la création du compte, avant tout envoi de données d'enfant : case non cochée d'avance.
- Texte court, en français et en arabe, qui nomme le caractère religieux possible du contenu.
- Date et version du texte acceptées enregistrées ; retrait possible à tout moment
  (bouton « Demander le retrait » : l'envoi s'arrête aussitôt, l'effacement est fait à la main).
- Sans compte, l'application reste utilisable : les données restent sur la tablette.

## Conservation et suppression

- Données gardées tant que le compte est actif, effacées après **24 mois** sans connexion (**à coder**).
- Une seule copie par enfant, la dernière : aucun historique en ligne.
- Demandes des parents : expirent après 7 jours, effacées 30 jours après traitement, ou après leur date limite si la
  tablette ne les a jamais reçues (codé, migration 16, **à installer et activer**).
- Codes pour relier une tablette : valables 10 minutes, effacés après un jour (au code demandé ensuite).
- Le parent peut supprimer un enfant depuis son téléphone : copie, réponses et listes sont effacées en base aussitôt
  (migration 8) ; la tablette garde ses données. Supprimer son compte est codé (migration 14), **à installer avant l'ouverture**.
- Sauvegardes du fournisseur : durée à vérifier selon l'offre choisie.
- Exports chiffrés sur l'ordinateur du propriétaire : 14 jours (proposition du 2027-01-01), puis supprimés à la main
  ([guide](../SAUVEGARDE-DE-LA-BASE.md)).
- Accès et export : la sauvegarde en texte existe déjà sur la tablette ; un export du compte est à prévoir.

## Hébergement

Supabase : deux projets, test et production, tous les deux dans la région **Francfort** (Union européenne), choisie
à leur création. Le projet de test ne reçoit que des données fabriquées.

## Sous-traitants

| Service               | Rôle                                                             | Données reçues                                      |
| --------------------- | ---------------------------------------------------------------- | --------------------------------------------------- |
| Supabase              | comptes et base de données                                       | toutes les données du tableau ci-dessus             |
| Supabase (décors)     | décors de saison, lus par toutes les tablettes, même non reliées | adresse IP (journaux), rien sur l'enfant            |
| Cloudflare Pages      | hébergement des fichiers de l'application                        | adresse IP des visiteurs (journaux de Cloudflare)   |
| Google Firebase       | synchronisation provisoire actuelle, gardée en parallèle         | prénom, genre, thème, journées faites, défis, malus |
| MyMemory (Translated) | bouton « Proposer une traduction »                               | le texte saisi seulement, ni prénom ni avancement   |

## Avant d'ouvrir des comptes hors de la famille

Ce qui est vérifié et ce qui reste à faire pour chaque point : [dossier RGPD](rgpd-dossier.md).

- [ ] Accord de sous-traitance (DPA) de Supabase et transferts hors UE vérifiés.
- [ ] Politique de confidentialité en français et en arabe, avec un contact.
- [ ] Besoin d'une analyse d'impact (AIPD) évalué : mineurs et données sensibles la rendent probable.
- [ ] Date de fin de Firebase fixée.
