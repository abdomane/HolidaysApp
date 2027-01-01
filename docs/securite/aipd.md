# Analyse d'impact (AIPD) : « Zahrati », bêta de 10 familles

**Rédigée le 2026-12-26 par Claude, à relire et à décider par le propriétaire. Ce n'est pas un avis juridique.**
Pourquoi elle est nécessaire : [première évaluation](aipd-premiere-evaluation.md). Sources : [dossier RGPD](rgpd-dossier.md).

Dans tout le document : ✅ en service aujourd'hui, 🔧 à coder ou à régler. **Une mesure 🔧 ne compte pas tant qu'elle n'est
pas faite.**

## 1. Le traitement

| Question             | Réponse                                                                                                                                            |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| But                  | aider des enfants à suivre leur programme de vacances ; permettre à leurs parents de le suivre à distance ; faire des défis entre familles proches |
| Responsable          | le propriétaire de l'application (nom et contact dans la politique de confidentialité)                                                             |
| Personnes            | 10 familles connues au plus : parents, et enfants d'école primaire surtout                                                                         |
| Base juridique       | accord **explicite** d'un titulaire de l'autorité parentale (articles 6, 8 et 9)                                                                   |
| Sans accord          | l'application marche sur la tablette seule, sans compte                                                                                            |
| Décision automatique | aucune ; les étoiles et badges n'ont d'effet que dans l'application                                                                                |

### Les données

| Donnée                                                                                            | Où                   | Qui la voit                                        | Durée                                                    |
| ------------------------------------------------------------------------------------------------- | -------------------- | -------------------------------------------------- | -------------------------------------------------------- |
| E-mail du parent, mot de passe (illisible)                                                        | Supabase, Francfort  | le parent ; le créateur d'un code voit l'e-mail 🔧 | jusqu'à la suppression du compte                         |
| Copie du programme : prénom ou surnom, genre, **sourates**, missions, étoiles, récompenses, malus | Supabase, Francfort  | les parents de la famille                          | une seule copie, la dernière                             |
| Listes et plans modifiables à distance                                                            | Supabase, Francfort  | les parents de la famille                          | jusqu'à l'effacement de l'enfant ou du compte            |
| Réponses aux demandes de l'enfant                                                                 | Supabase, Francfort  | les parents de la famille                          | 30 jours 🔧                                              |
| Prénom ou surnom, thème, journées réussies, défis 🔧                                              | Supabase, Francfort  | les familles acceptées de la grande famille        | jusqu'au départ de la grande famille                     |
| Programme complet                                                                                 | la tablette          | qui tient la tablette                              | jusqu'à « Tout effacer »                                 |
| Adresse IP                                                                                        | Cloudflare, Supabase | ces prestataires                                   | selon leurs règles ; journaux Supabase 365 jours au plus |

Prestataires : Supabase (comptes, base), Cloudflare (hébergement), Google par un compte Gmail (e-mails 🔧), MyMemory
(traduction, seulement si le parent touche le bouton). Firebase est abandonné ; sa base est vide, d'après le propriétaire.

**Prévu 🔧 : Resend** (États-Unis) enverra les e-mails à la place de Gmail, qui restera en secours et recevra les réponses
(décision du 2027-01-01). Il recevra l'adresse du parent et le contenu du message, gardés 30 jours aux États-Unis, même avec
un envoi depuis l'Irlande. Aucune donnée d'enfant dans ces e-mails. Sources : [dossier RGPD](rgpd-dossier.md), « Resend ».

### Le trajet

Tablette → Supabase → téléphone des parents. Aucune donnée d'enfant ne part avant l'accord et la liaison par un code ✅.

**Prévu, couvert par l'accord `2027-01-e`, pas encore codé** (décisions du 2027-01-01) :

- **Retrouver un enfant sur une nouvelle tablette** ([conception](../conception-nouvelle-tablette.md)) : la dernière copie
  revient sur une tablette, à la demande d'un parent. La copie contiendra aussi les sourates « déjà connues » et la
  récitation déclarée ; rien de cela ne part sans le nouvel accord.
- **Totaux sans nom**, lus par l'administrateur seul et gardés chaque semaine : familles, enfants reliés et tablettes actives,
  puis missions, étoiles et pièces. Ni nom, ni numéro de famille. Avec dix familles au plus, un total reste proche de
  personnes connues : ne jamais le découper par famille, par groupe ou par enfant.

À part, et sans accord : un **rapport technique** quand l'application a un problème, sans donnée sur l'enfant ni numéro
d'appareil, effacé après 30 jours, que le parent peut refuser ([conception-erreurs.md](conception-erreurs.md)). Le droit de
l'envoyer par défaut est **NON VÉRIFIÉ**.

## 2. Nécessité et proportion

| Donnée                             | Peut-on s'en passer ?                   | Décision proposée                                                |
| ---------------------------------- | --------------------------------------- | ---------------------------------------------------------------- |
| Prénom                             | oui                                     | proposer un surnom dès la création du profil 🔧                  |
| Genre                              | non : accords en français et en arabe   | garder                                                           |
| Sourates                           | non : c'est le but de l'application     | accord explicite ; **jamais** montrées à une autre famille       |
| Malus                              | oui, ils sont en option                 | coefficient 0 par défaut ✅ ; jamais montrés à une autre famille |
| Textes libres                      | non                                     | rappeler : ni nom, ni adresse, ni santé 🔧                       |
| Date de naissance, photo, position | oui                                     | jamais demandées ✅                                              |
| Publicité                          | oui                                     | aucune ✅                                                        |
| Statistiques                       | oui, mais l'usage reste inconnu         | totaux sans nom seulement 🔧 ; droit **NON VÉRIFIÉ**             |
| Sourates « déjà connues »          | non : la reprise perdrait des badges    | dans la copie, après le nouvel accord 🔧                         |
| Récitation déclarée                | non : la reprise fausserait des étoiles | dans la copie, après le nouvel accord 🔧                         |
| Rapport technique d'erreur         | oui, mais les pannes restent cachées    | liste blanche, refus possible ; droit **NON VÉRIFIÉ**            |

**Droits** : voir et corriger ✅ ; effacer un enfant ✅ ; retirer l'accord ✅ (effacement à la main ensuite) ; supprimer son
compte 🔧 ; recevoir ses données : sauvegarde en texte sur la tablette ✅ ; l'autre parent peut s'opposer par le contact 🔧.

**Avis de l'enfant** : une phrase courte à lui lire, et « J'en ai parlé avec mon enfant » dans l'accord 🔧.

## 3. Les risques

Gravité et probabilité : 1 négligeable, 2 limitée, 3 importante, 4 maximale. « Après » suppose **toutes** les mesures faites.

| N°  | Risque                                                                            | Gravité | Avant | Mesures                                                                                                                                                  | Après |
| --- | --------------------------------------------------------------------------------- | ------- | ----- | -------------------------------------------------------------------------------------------------------------------------------------------------------- | ----- |
| R1  | Une autre famille ou un inconnu voit le programme d'un enfant                     | 3       | 3     | droits par famille dans la base, testés ✅ ; Firebase retiré 🔧 ; code à usage limité et « oui » de son créateur 🔧                                      | 1     |
| R2  | Les **convictions religieuses** d'une famille sont révélées                       | 3       | 2     | sourates jamais partagées hors de la famille 🔧 ; surnom conseillé 🔧 ; base chiffrée chez l'hébergeur                                                   | 1     |
| R3  | Le compte d'un parent est volé                                                    | 3       | 2     | mot de passe de 12 caractères ✅ ; adresse vérifiée 🔧 ; mot de passe oublié sûr 🔧                                                                      | 2     |
| R4  | Le compte d'administration est volé                                               | 4       | 2     | double authentification ; clé secrète hors du dépôt ✅ ; revue des accès chaque trimestre 🧑                                                             | 1     |
| R5  | Une tablette est perdue ou volée                                                  | 2       | 3     | retrait depuis le téléphone ✅ ; verrouillage de la tablette 🧑 ; code parent encore en clair (F-10)                                                     | 2     |
| R6  | Un malus, un défi ou une étoile est modifié par une autre famille                 | 2       | 3     | plus de clé partagée 🔧 ; malus réservés aux parents de l'enfant 🔧                                                                                      | 1     |
| R7  | Les données en ligne sont perdues                                                 | 2       | 2     | la tablette garde tout ✅ ; export chiffré chaque semaine 🧑                                                                                             | 1     |
| R8  | Les données restent trop longtemps                                                | 2       | 3     | supprimer son compte 🔧 ; contrôle hebdomadaire des retraits 🧑                                                                                          | 1     |
| R9  | L'enfant se sent surveillé, comparé ou puni                                       | 3       | 2     | malus à 0 par défaut ✅ ; participation aux défis choisie par enfant, départ possible 🔧 ; en parler avec lui                                            | 2     |
| R10 | L'accord vient de quelqu'un sans autorité parentale, ou l'autre parent s'y oppose | 3       | 2     | familles connues ; déclaration dans l'accord ✅ ; contact pour s'opposer 🔧                                                                              | 1     |
| R11 | Des autorités ou prestataires hors de l'Union accèdent aux données                | 2       | 2     | base à Francfort ✅ ; clauses types ✅ ; texte de l'accord complété 🔧 ; contrat archivé, Resend compris 🧑 ; aucune donnée d'enfant dans les e-mails ✅ | 2     |

À évaluer avant la reprise sur une nouvelle tablette (PR 3 à 5 de sa conception) : un code de reprise volé montrerait la
copie des enfants cochés. Mesures prévues 🔧 : dix minutes, une seule fois, et le téléphone prévient.

### Les trois qui comptent le plus

- **R1 et R2.** Le partage dans la grande famille ne montre que quatre choses. Mais « Zahrati » contient des
  sourates : savoir qu'un enfant l'utilise peut déjà laisser deviner une religion. Entre proches, c'est limité ; ce ne le
  serait pas pour une ouverture au public.
- **R9.** Ce risque n'est pas technique. Un suivi quotidien et un classement peuvent peser sur un enfant. Conseils à
  montrer aux parents : commencer sans malus, regarder ensemble, et accepter un « non ».
- **R4.** Une seule personne administre tout. C'est la protection la plus importante à vérifier.

## 4. Conclusion proposée

Si toutes les mesures 🔧 et 🧑 sont faites, aucun risque restant n'est élevé : la bêta peut s'ouvrir sans consulter la CNIL
(article 36). **Aujourd'hui, elles ne le sont pas : aucune autre famille ne doit être invitée.**

**À refaire** si la bêta dépasse 10 familles, s'ouvre au public, change de prestataire, partage une donnée de plus entre
familles, ou après un incident.

## 5. Décision du propriétaire

À remplir par le propriétaire, et par lui seul. Ne pas mettre son nom dans ce dépôt : la version signée se garde ailleurs.

- [ ] J'ai relu cette analyse et les notes de la section 3.
- [ ] La double authentification est active sur Supabase, GitHub, Cloudflare, le compte Gmail de l'application et Resend
      dès son ouverture.
- [ ] J'ai demandé l'avis d'un ou deux parents. Leur avis :
- [ ] J'accepte les risques restants.
- Date :
