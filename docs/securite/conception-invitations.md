# Conception : inviter un parent sans script SQL

**Statut : proposition du 2026-12-26, à valider par le propriétaire (section 14). Rien n'est codé, aucune migration
n'est écrite.** Elle complète la section 2 de [conception-supabase.md](conception-supabase.md). Le volet données
personnelles est dans [rgpd-dossier.md](rgpd-dossier.md), le calendrier dans [ouverture-beta.md](ouverture-beta.md).

## 1. En bref

- Aujourd'hui, le propriétaire crée chaque compte dans Supabase, puis lance un script SQL.
- Demain, il crée un **code** dans l'application et le donne à la personne. Le code sert une fois, pendant 24 heures.
- La personne tape le code et son adresse. Une **fonction du serveur** crée le compte et envoie un lien par e-mail.
- L'inscription publique reste **fermée** : sans code valable, aucun compte.
- Il n'existe **aucune liste de familles** : l'application ne montre jamais les familles existantes.
- Pour rejoindre une famille qui a déjà des enfants, le propriétaire **confirme** la personne avant qu'elle voie quoi
  que ce soit.
- Aucune règle d'étoiles, de pièces ou de malus ne change.

## 2. Deux codes, deux usages

|                         | « Rejoindre ma famille »                | « Créer sa propre famille »                 |
| ----------------------- | --------------------------------------- | ------------------------------------------- |
| Pour qui                | l'autre parent des mêmes enfants        | une autre famille, avec ses propres enfants |
| Qui crée le code        | le parent propriétaire de cette famille | l'administrateur de l'application seulement |
| Rôle obtenu             | `parent`                                | `proprietaire` d'une famille neuve et vide  |
| Ce que la personne voit | tous les enfants de la famille          | rien, jusqu'à ce qu'elle relie sa tablette  |
| Confirmation            | **oui**, par le propriétaire            | non : il n'y a rien à protéger              |

**Premier cas concret** (une personne de la famille élargie, son propre enfant) : c'est « créer sa propre famille ».
Avec « rejoindre ma famille », elle verrait tous les enfants de l'autre foyer.

« Administrateur » existe déjà : table `private.administrateurs` et `private.est_administrateur()` (migration 5).
Un parent ordinaire ne peut pas inviter une autre famille : sinon la bêta grandirait sans contrôle.

## 3. Le déroulé

### Côté invitant

1. Espace du parent > « Inviter un parent ». L'administrateur voit deux choix, un autre propriétaire un seul.
2. Un code de **16 caractères** s'affiche, en quatre groupes de quatre, avec « Valable 24 heures, une seule fois ».
   Il n'est affiché qu'une fois : la base ne le connaît pas.
3. L'invitant le transmet lui-même, de préférence de vive voix ou par une messagerie privée. L'application n'envoie rien
   à l'invité à ce stade.
4. Une liste montre ses invitations : date, fin de validité, état (en attente, utilisée, expirée, annulée), et un
   bouton « Annuler ».
5. Pour « rejoindre ma famille », une fois l'adresse vérifiée, une carte apparaît : « [adresse] veut rejoindre votre
   famille. Est-ce la bonne personne ? » avec « Oui, donner accès » et « Non, refuser ».

Seize caractères, et non douze : un code de parent ne se confond pas avec un code de tablette, et l'écran peut le dire.

### Côté invité

1. « Je suis parent » > « J'ai un code d'invitation ».
2. Il tape le code et son adresse e-mail. Le lien vers la politique de confidentialité est visible **avant** l'envoi.
3. Dans tous les cas, l'écran répond la même phrase (section 7).
4. Il ouvre le lien reçu, vérifie son adresse et choisit son mot de passe (12 caractères au moins). Cet écran existe
   déjà : `src/ui/views/lien-parent.js`.
5. **Famille neuve** : l'accord s'affiche, puis « Relier une tablette ».
   **Famille existante** : « Le propriétaire de la famille doit confirmer votre accès », puis le suivi s'ouvre.

Comme aujourd'hui, un compte parent ne s'ouvre pas sur un appareil qui a des profils d'enfants.

### Le moment de l'accord

| Étape                     | Ce qui est demandé                                   | Pourquoi là                                   |
| ------------------------- | ---------------------------------------------------- | --------------------------------------------- |
| Avant de donner l'adresse | rien à cocher ; politique de confidentialité visible | l'adresse est déjà une donnée personnelle     |
| Première connexion        | l'accord complet (`src/ui/views/accord.js`)          | c'est le parent qui le donne, pas l'invitant  |
| Créer un code de tablette | refusé sans accord (règle actuelle de `creer_code`)  | aucune donnée d'enfant ne part avant l'accord |

L'invitant ne peut **jamais** donner l'accord à la place de l'invité. Dans une famille existante, l'accord déjà donné
vaut pour la famille (décision du 2026-12-22) ; le nouveau parent voit sa date et peut demander le retrait.

## 4. Tables

La table `invitations` actuelle reste telle quelle : elle sert aux tablettes, avec une durée de 10 minutes imposée par
une contrainte. Mélanger les deux ferait courir le risque qu'un code de tablette ouvre un accès de parent.

### `invitations_parents` (nouvelle)

| Colonne               | Type              | Rôle                                                   |
| --------------------- | ----------------- | ------------------------------------------------------ |
| `id`                  | identifiant       | clé primaire                                           |
| `genre`               | texte             | `rejoindre` ou `nouvelle`                              |
| `famille_id`          | identifiant       | rempli si `rejoindre`, vide si `nouvelle` (contrainte) |
| `empreinte_code`      | texte, unique     | empreinte SHA-256 ; **jamais le code**                 |
| `cree_par`, `cree_le` | identifiant, date | posés par le serveur                                   |
| `expire_le`           | date et heure     | 24 heures au plus après `cree_le` (contrainte)         |
| `essais`              | entier, 0 à 5     | adresses essayées avec ce code                         |
| `utilisee_le`         | date et heure     | rempli = code brûlé                                    |
| `annulee_le`          | date et heure     | rempli = annulée ou refusée par l'invitant             |
| `compte_id`           | identifiant       | le compte invité ; vidé si le compte est supprimé      |
| `confirmee_le`        | date et heure     | `rejoindre` seulement : le propriétaire a dit oui      |

- RLS activée et **aucune règle** : personne ne la lit ni ne l'écrit en direct, comme `invitations`.
- L'adresse e-mail n'y est pas. Elle reste dans le service de comptes.
- Une ligne est effacée 30 jours après sa création. Effacer la famille l'efface aussi.

Empreinte sans sel : suffisant ici, car un code de 16 caractères pris au hasard parmi 31 (environ 79 bits) ne se
retrouve pas par essais, contrairement à un mot de passe.

## 5. Fonctions

### Dans la base

| Fonction                         | Appelée par                 | Ce qu'elle fait                                                                    |
| -------------------------------- | --------------------------- | ---------------------------------------------------------------------------------- |
| `creer_invitation_parent(genre)` | un parent connecté          | vérifie le droit et les plafonds, crée la ligne, renvoie le code une fois          |
| `mes_invitations()`              | l'invitant                  | ses invitations, sans code ; l'adresse seulement s'il y a une personne à confirmer |
| `annuler_invitation(id)`         | l'invitant                  | annule un code, ou refuse la personne ; effet immédiat                             |
| `confirmer_parent(id)`           | le propriétaire             | ajoute la ligne dans `parents`, si l'adresse est vérifiée                          |
| `utiliser_mon_invitation(code)`  | un compte sans famille      | pour quelqu'un qui a déjà un compte (section 7)                                    |
| `reserver_invitation(empreinte)` | le serveur (`service_role`) | brûle le code en une seule opération et compte l'essai                             |
| `rendre_invitation(id)`          | le serveur                  | rend le code si le compte n'a pas pu être créé, tant que `essais < 5`              |
| `rattacher_invite(id, compte)`   | le serveur                  | `nouvelle` : crée la famille et son propriétaire ; `rejoindre` : note le compte    |

Règles communes, à écrire dans la base et pas seulement dans l'écran :

- droits retirés à `public` et `anon`, `search_path` vide, comme les fonctions actuelles ;
- la famille et le rôle viennent **toujours** de l'invitation, jamais de la demande ;
- au moment d'utiliser le code **et** de confirmer, le serveur revérifie que l'invitant a encore son droit : un
  propriétaire rétrogradé ou un administrateur retiré n'a plus d'invitation valable ;
- une famille dont le retrait est demandé ne peut plus inviter ; ses invitations en cours sont annulées ;
- plafonds : 3 invitations en attente par invitant, 4 parents par famille, et **10 familles pendant la bêta**, codes en
  attente compris. Un verrou évite que deux créations simultanées dépassent le plafond.

### Sur le serveur : `accepter-invitation`

Même construction que `relier-tablette` : `index.ts` branche, `traiter.js` contient la logique testée. Appelée sans
session, elle est protégée par le code. La clé secrète reste côté serveur.

1. Contrôler la forme : code de 16 caractères, adresse plausible de 254 caractères au plus. Sinon : 400.
2. `reserver_invitation`. Refusé : 403, **aucun e-mail**, même réponse pour inconnu, expiré, utilisé ou annulé.
3. `auth.admin.inviteUserByEmail(adresse)`, avec une adresse de retour fixée dans le code, jamais reçue de l'appelant.
4. `rattacher_invite`. En cas d'échec : supprimer le compte créé, puis `rendre_invitation`.
5. Répondre toujours `{envoye: true}`.

Si le serveur s'arrête entre 2 et 4, le code reste brûlé : l'invitant en crée un autre. C'est le bon côté pour
échouer. La fonction ne renvoie ni jeton, ni identifiant de famille, et n'écrit dans son journal ni code ni adresse.

**À forcer** : l'exécution à Francfort. Par défaut, Supabase lance une fonction dans la région la plus proche de
l'appelant (documentation du 2026-11-18). Le paramètre `forceFunctionRegion=eu-central-1` convient à un navigateur.

**À essayer d'abord sur le projet de test** : que `inviteUserByEmail` marche avec l'inscription fermée. L'invitation
depuis le tableau de bord est prévue ainsi, mais n'a pas encore été essayée avec un vrai e-mail.

## 6. E-mails : le choix qui change le reste

Vérifié le 2026-12-26 dans la documentation Supabase (page du 2026-12-19) : sans service d'envoi à soi (SMTP), les
e-mails ne partent **qu'aux membres de l'équipe Supabase**, à 2 par heure, quelle que soit l'offre. Un SMTP fonctionne
aussi avec l'offre gratuite ; la limite passe alors à 30 par heure, réglable.

|                               | **A. Avec service d'envoi (recommandé)**     | B. Sans service d'envoi                                               |
| ----------------------------- | -------------------------------------------- | --------------------------------------------------------------------- |
| Création du compte            | lien reçu, puis mot de passe                 | mot de passe tapé avec le code, `createUser` + adresse dite confirmée |
| Adresse vérifiée              | oui, par le lien                             | **non**                                                               |
| Révéler qu'une adresse existe | non : même réponse                           | oui, un peu : la création réussit ou échoue                           |
| Mot de passe oublié           | « Mot de passe oublié ? » en libre-service   | le propriétaire s'en occupe à la main                                 |
| Prévenir en cas de problème   | possible                                     | impossible                                                            |
| À ajouter                     | un domaine d'envoi, un sous-traitant de plus | rien                                                                  |

**Recommandation : A, et ne pas coder B.** La décision 11 du 2026-12-22 demandait déjà un service d'envoi avant
d'ouvrir à d'autres familles. La famille pilote peut, elle, être créée avec le script actuel, sans attendre ce code.

### Risques d'une adresse non vérifiée (option B, ou script manuel)

- **Faute de frappe** : le jour où un service d'envoi existe, le lien « mot de passe oublié » part chez un inconnu, qui
  prend le compte et voit l'enfant.
- **Adresse de quelqu'un d'autre** : la vraie personne ne peut plus s'inscrire, et reçoit des messages non demandés.
- **Contact impossible** : on ne peut pas prévenir le parent d'une fuite de données.

Parade pour la famille pilote : relire l'adresse avec la personne, puis lui faire ouvrir un lien de récupération dès que
le service d'envoi existe. **Avant d'activer « Mot de passe oublié ? »**, faire de même pour tout compte créé à la main.

### Mot de passe oublié

- **Avec service d'envoi** : lien « Mot de passe oublié ? » sous la connexion. Réponse unique : « Si un compte existe avec
  cette adresse, un message vient de partir. » Le lien ouvre l'écran existant. Une limite de 60 secondes par adresse
  existe déjà chez Supabase.
- **Sans service d'envoi** : le propriétaire vérifie de vive voix que c'est la bonne personne, puis lui transmet un lien
  de récupération créé côté serveur (`generateLink`, type `recovery`). Ce lien **vaut un mot de passe** : à usage unique,
  court, jamais dans un groupe. À défaut, la procédure actuelle de
  [MISE-EN-PRODUCTION.md](../MISE-EN-PRODUCTION.md) (nouveau compte, puis rattachement) reste valable.
- Dans les deux cas : jamais de mot de passe choisi par le propriétaire, jamais de question secrète. Les autres
  sessions du compte doivent être fermées après le changement : à vérifier sur le projet de test.

Certaines messageries ouvrent les liens pour les contrôler, ce qui les consomme. Parade : l'e-mail contient aussi un
code à taper, à défaut un bouton « Renvoyer ». Désactiver le suivi des clics chez le prestataire, qui déforme les liens.

## 7. Compte existant, compte déjà rattaché, messages

| Situation                          | Ce qui se passe                                                                                                 |
| ---------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| L'adresse a déjà un compte         | même réponse ; le code est rendu ; aucun compte n'est modifié                                                   |
| Compte existant **sans famille**   | la connexion réussit et propose « J'ai un code » (`utiliser_mon_invitation`)                                    |
| Compte déjà dans **cette** famille | « Vous faites déjà partie de cette famille », visible seulement une fois connecté ; code non brûlé              |
| Compte dans une **autre** famille  | refus : un compte n'a qu'une famille (choix T6). Il doit d'abord la quitter ; jamais de déplacement automatique |
| Compte technique d'une tablette    | refus : une tablette ne devient jamais parent                                                                   |
| Seul propriétaire de sa famille    | il ne peut pas la quitter (contrainte actuelle) : il nomme un autre propriétaire, ou supprime la famille        |

Aujourd'hui, `connecter` ferme la session d'un compte sans famille. Il faudra la garder le temps de saisir le code.

**Les phrases** (l'arabe est **à relire par un arabophone**) :

| Cas                     | Français                                                                                                                               | Arabe                                                                                                         |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Code accepté, toujours  | Si cette adresse peut être utilisée, un message vient de partir. Vous avez déjà un compte ? Connectez-vous, puis saisissez votre code. | إذا كان من الممكن استعمال هذا العنوان، فقد أُرسلت إليه رسالة. لديكم حساب بالفعل؟ سجّلوا الدخول ثم أدخلوا الرمز. |
| Code refusé, toujours   | Ce code n’est pas valable. Demandez-en un nouveau à la personne qui vous a invité.                                                     | هذا الرمز غير صالح. اطلبوا رمزًا جديدًا ممن دعاكم.                                                              |
| Attente de confirmation | Votre compte est prêt. La personne qui vous a invité doit maintenant confirmer votre accès.                                            | حسابكم جاهز. على من دعاكم أن يؤكد الآن السماح لكم بالدخول.                                                    |

**Limite à connaître** : quelqu'un qui possède un code valable pourrait mesurer le temps de réponse et deviner si une
adresse a un compte. Il ne peut essayer que 5 adresses par code. C'est accepté pour la bêta.

## 8. Limiter les essais

- **Deviner un code** : impossible en pratique. Même avec 10 codes actifs et 1000 essais par seconde pendant 24 heures, la
  probabilité est inférieure à une sur cent mille milliards. Aucun blocage par adresse IP n'est donc nécessaire
  pour protéger les données, et on évite de stocker des adresses IP.
- **Envoyer des e-mails en masse** : il faut un code valable, et 5 adresses au plus par code.
- **Remplir la base ou épuiser le quota** : les plafonds de la section 5. Un code faux n'écrit aucune ligne.
- **Pas de blocage général** après trop d'erreurs : un inconnu pourrait s'en servir pour fermer la porte à tous.
- Le nombre de refus se lit dans les journaux du serveur ; une hausse anormale se traite à la main pendant la bêta.

## 9. Annuler, retirer, nettoyer

- **Annuler un code** : effet immédiat, même si la personne a déjà reçu son lien. Le compte existe peut-être, mais sans
  famille il ne voit rien.
- **Retirer un parent** : le droit existe dans la base (`parents_retirer`, propriétaire seulement) ; l'écran est à faire.
  L'accès aux données cesse à la demande suivante, car les règles relisent la table à chaque fois.
- **Nettoyage** : un compte jamais confirmé est supprimé après 7 jours. Pour une famille neuve, effacer **la famille
  d'abord**, le compte ensuite : la base refuse de laisser une famille sans propriétaire.
- **Supprimer son compte** : à coder avant l'ouverture (note RGPD). Le propriétaire seul supprime aussi sa famille, après
  confirmation. Le parent non propriétaire quitte la famille, sans rien effacer d'autre.

## 10. Menaces et parades

| Menace                                                           | Gravité | Parade                                                                                                  |
| ---------------------------------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------- |
| Code « rejoindre » intercepté : un inconnu veut voir les enfants | haute   | adresse montrée au propriétaire, **rien n'est visible avant sa confirmation** ; annulation              |
| Le propriétaire confirme sans lire                               | haute   | l'adresse en grand, « Non » aussi visible que « Oui », pas de notification à confirmer d'un geste       |
| Code « nouvelle famille » intercepté                             | basse   | une famille vide ; elle se voit dans la liste et se supprime                                            |
| Code retrouvé dans la base                                       | basse   | empreinte seule                                                                                         |
| Code dans l'historique ou les journaux                           | basse   | code tapé, pas de lien ; envoyé dans le corps de la demande ; jamais journalisé                         |
| Deux personnes utilisent le code en même temps                   | moyenne | une seule opération brûle le code, comme pour les tablettes                                             |
| Un parent se donne un rôle ou une famille                        | haute   | rôle et famille lus dans l'invitation ; pas de droit `insert` sur `parents`                             |
| Un invité change de famille par surprise                         | haute   | un compte déjà rattaché est toujours refusé                                                             |
| Vol de la clé secrète                                            | haute   | seulement dans les secrets Supabase ; à changer au moindre doute                                        |
| Lien d'e-mail envoyé vers un faux site                           | haute   | adresse de retour fixée ; liste des retours autorisés sans joker                                        |
| Message imitant l'application                                    | moyenne | l'e-mail ne demande jamais de mot de passe ; domaine d'envoi signé (SPF, DKIM, DMARC)                   |
| Boîte e-mail d'un parent piratée                                 | haute   | reste possible ; « Fermer mes autres sessions » et prévenir le propriétaire                             |
| Conflit entre parents séparés                                    | haute   | hors de portée technique : le propriétaire décide, l'autre parent peut s'opposer (voir le dossier RGPD) |
| Fausse déclaration d'autorité parentale                          | moyenne | invitation personnelle seulement, familles connues, phrase explicite dans l'accord                      |

## 11. Partager la clé Firebase entre familles

C'est le point le plus faible de l'idée « une famille Supabase chacun, défis communs par Firebase ».

**Ce que la clé permet**, d'après `FB_RULES` et `src/sync/firebase/` : il n'y a ni compte ni rôle. Qui a la clé
**lit et écrit tout**, pour toutes les tablettes reliées.

| Partagé                                    | Conséquence entre deux foyers                                                                                           |
| ------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------- |
| Prénom, genre, thème, journées des enfants | chaque foyer voit ceux des autres enfants, et peut les effacer                                                          |
| Défis                                      | chacun peut créer, clôturer ou supprimer un défi ; un prix peut donner jusqu'à 100 étoiles à un enfant d'un autre foyer |
| Malus                                      | chacun peut noter, « racheter » ou effacer un malus d'un enfant d'un autre foyer                                        |
| **Coefficient des malus**                  | **une seule valeur pour tous** : le dernier foyer qui le règle l'impose aux autres                                      |
| La clé elle-même                           | impossible de la retirer à un seul foyer : il faut recréer une famille et relier toutes les autres tablettes            |

**Le mélange va plus loin que Firebase.** Le coefficient reçu par Firebase devient celui de la tablette
(`store.mco`), et la tablette l'envoie ensuite à **sa** famille Supabase (`src/core/reglages.js`). Un réglage fait dans un
foyer arrive donc sur le téléphone des parents de l'autre, et peut retirer des étoiles à leurs enfants. Les malus notés
par l'autre foyer arrivent aussi dans la copie. C'est une lecture du code, pas un essai sur deux tablettes.

De plus :

- le bouton « Demander le retrait » arrête Supabase, **pas Firebase** ;
- le texte de l'accord ne parle pas de Firebase ni des autres foyers ;
- le code parent d'une seule tablette suffit à agir sur tous les enfants.

**Recommandation pour la bêta**

1. **Aucune clé Firebase partagée avec une famille de la bêta.** Elles n'ont pas de défi commun entre foyers. C'est à dire
   clairement avant l'inscription.
2. **Exception possible pour la famille pilote**, si les deux foyers le veulent : l'autre parent est prévenu par écrit de
   ce que contient le tableau ci-dessus ; les deux foyers choisissent ensemble le coefficient, 0 par défaut ; la clé ne
   va que sur leurs appareils ; l'exception s'arrête à la date de fin de Firebase.
3. **Ensuite**, des défis entre familles sur Supabase, conçus à part : un groupe que chaque parent accepte de rejoindre et
   peut quitter, qui ne partage qu'un surnom et un score, et **jamais** les malus ni le coefficient.

Séparer malus et coefficient des défis dans Firebase demanderait de modifier une synchronisation qu'on va arrêter, et
toucherait à une règle métier (« le coefficient vaut pour toute la famille ») : non recommandé.

## 12. Tests

**pgTAP** (`supabase/tests/invitations-parents.test.sql`)

1. Sans connexion, et depuis une tablette : aucune des fonctions n'est permise ; la table ne se lit pas.
2. Un parent non propriétaire ne crée pas de code ; un propriétaire ne crée pas de code « nouvelle ».
3. Le code a 16 caractères de l'alphabet prévu ; seule son empreinte est dans la base.
4. Expiré, annulé, déjà utilisé, sixième essai : refusés. Deux réservations du même code : une seule réussit.
5. Une durée de plus de 24 heures est refusée par la contrainte.
6. L'invitant perd son droit après la création : le code et la confirmation sont refusés.
7. « Nouvelle » : une famille sans accord et un propriétaire. « Rejoindre » : **aucune ligne dans `parents`** avant la
   confirmation, et l'invité ne lit aucune copie.
8. Confirmer sans adresse vérifiée, ou depuis une autre famille : refusé.
9. Un compte déjà rattaché, ou une tablette : refusé, et sa famille ne change pas.
10. Plafonds respectés ; le retrait de l'accord annule les invitations.
11. `mes_invitations` ne montre jamais l'invitation, ni l'adresse, d'une autre famille.
12. Un code de tablette ne vaut rien ici, et un code de parent ne relie pas une tablette.

**Fonction** (`tests/unit/accepter-invitation.spec.js`, client simulé comme dans `relier.spec.js`)

- méthodes et origines autorisées ; demande mal formée ;
- code refusé : aucun appel au service de comptes ;
- adresse déjà connue et adresse nouvelle : réponses **identiques**, au caractère près ;
- panne à chaque étape : compte supprimé, code rendu ; le journal ne contient ni code ni adresse ;
- l'adresse de retour ne dépend pas de la demande.

**Écrans** (Playwright, faux serveur, **en français et en arabe**, à 390 px)

- créer, copier, annuler un code ; il disparaît quand on quitte l'écran ;
- parcours de l'invité : code, message, lien, mot de passe, accord ; attente puis confirmation ;
- code avec espaces, tirets ou minuscules accepté ; code et adresse affichés de gauche à droite dans la page arabe ;
- hors ligne, code refusé, compte déjà rattaché ; lecteur d'écran : erreurs annoncées ;
- appareil avec un profil d'enfant : l'invitation ne s'y ouvre pas ;
- « application publiée » : une tablette non reliée n'envoie toujours rien.

**À la main**, sur le projet de test : une vraie adresse chez trois messageries courantes, dont le dossier indésirables.

## 13. Installation, retour en arrière et découpage

**Ordre** : migration, fonction, puis écran. La migration n'ajoute que des objets nouveaux : l'application actuelle
continue de marcher sans les voir.

**Retour en arrière**

1. Fermer tout de suite : retirer le droit d'exécuter `creer_invitation_parent` et supprimer `accepter-invitation`. Plus
   aucun code ne se crée ni ne s'utilise ; les parents déjà inscrits gardent leur accès.
2. Masquer les écrans par une PR ; effectif sur un appareil après « Recharger ».
3. Laisser la table : l'enlever demanderait une nouvelle migration, sans urgence. Les scripts SQL marchent toujours.

**Petites PR**, chacune publiable seule :

| N°  | Contenu                                                                     | Dépend de             |
| --- | --------------------------------------------------------------------------- | --------------------- |
| 1   | Politique de confidentialité dans l'application, nouveau texte de l'accord  | textes validés        |
| 2   | Migration 11 : table, fonctions, tests pgTAP                                | décisions, section 14 |
| 3   | Fonction `accepter-invitation` et ses tests                                 | 2, service d'envoi    |
| 4   | Écran de l'invité : code, message, attente ; compte sans famille            | 3                     |
| 5   | Écran de l'invitant : créer, annuler, confirmer, retirer un parent          | 2                     |
| 6   | « Mot de passe oublié ? »                                                   | service d'envoi       |
| 7   | Supprimer mon compte et ma famille ; nettoyage des comptes jamais confirmés | 2                     |

Pour ne rien montrer à moitié, l'écran 5 ne s'affiche qu'une fois 3 et 4 installés.

## 14. Choix à valider

| N°  | Question                                        | Recommandation                                                      |
| --- | ----------------------------------------------- | ------------------------------------------------------------------- |
| I1  | Service d'envoi d'e-mails                       | oui, avant toute famille de la bêta ; ne pas coder l'option B       |
| I2  | Confirmation du propriétaire pour « rejoindre » | oui : c'est elle qui protège les enfants si le code s'égare         |
| I3  | Forme du code                                   | 16 caractères, 24 heures, 5 adresses au plus                        |
| I4  | Qui invite une nouvelle famille                 | l'administrateur seulement                                          |
| I5  | Plafond de la bêta                              | 10 familles, imposé par la base                                     |
| I6  | Clé Firebase partagée                           | non pour la bêta ; exception écrite et datée pour la famille pilote |
