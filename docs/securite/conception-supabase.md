# Conception de sécurité : suivi parent sur Supabase

> **Document historique (2026-12-31).** Firebase est abandonné : défis et malus passent par Supabase depuis les
> migrations 11 et 12 ([ADR 0005](../adr/0005-une-seule-base.md)). Les phrases qui les laissent sur Firebase sont
> dépassées. Les règles d'accès et les choix T1 à T10 restent la référence.

**Validé par le propriétaire le 2026-12-22** : les tables, les choix T1 à T10 et les décisions 1 à 12, avec la
recommandation de chaque ligne. Aucune clé ni mot de passe ici.

## Les tables

### En dix lignes

1. La base en ligne est comme un classeur : chaque **table** est une feuille, chaque **ligne** une fiche.
2. Tout est rangé par **famille**. Une famille ne voit jamais les fiches d'une autre.
3. Les **parents** ont un compte (e-mail et mot de passe). Les enfants n'en ont pas.
4. La **tablette** d'un enfant est reliée à la famille par un code donné par un parent.
5. La tablette reste la source : elle envoie une **copie** de son enfant à chaque enregistrement.
6. Les parents **lisent** la copie ; ils ne la modifient pas.
7. Pour valider une habitude, une bonne action ou une conversion, le parent dépose une **demande**.
8. La tablette lit la demande, l'applique avec les règles actuelles, puis renvoie une copie à jour.
9. Aucune règle d'étoiles ne change, et le code parent (PIN) ne quitte jamais la tablette.
10. Une famille occupe environ 1 Mo sur les 500 Mo gratuits (estimation, pas mesurée en vraie grandeur).

### Les liens

```
familles
 ├── parents ──────────── compte Supabase d'un parent (e-mail, mot de passe gérés par Supabase)
 ├── invitations          (code pour relier une tablette)
 ├── appareils ────────── compte technique Supabase d'une tablette
 │     └── appareil_enfants ──(enfant_gid)──┐
 ├── copies      (une par enfant)  ─────────┤  même enfant_gid
 └── demandes    (des parents)     ─────────┘
```

`enfant_gid` est l'identifiant que l'application donne déjà à chaque enfant. Il n'y a pas de table des enfants :
leur fiche est dans la copie.

Dans les tableaux, « oui » veut dire colonne obligatoire. « Personne » désigne quelqu'un qui n'a que la clé
publique : il ne lit et n'écrit **rien**, dans aucune table.

### `familles` : le foyer et l'accord donné pour ses données

| Colonne                | Type          | Rôle                                   | Oblig. |
| ---------------------- | ------------- | -------------------------------------- | ------ |
| `id`                   | identifiant   | **clé primaire**                       | oui    |
| `consentement_version` | texte         | quelle version du texte a été acceptée | non    |
| `consentement_le`      | date et heure | quand                                  | non    |
| `consentement_par`     | identifiant   | quel parent                            | non    |
| `retrait_demande_le`   | date et heure | un parent a demandé le retrait         | non    |
| `creee_le`             | date et heure | création                               | oui    |

- **Lit** : les parents de la famille. **Écrit** : le serveur, à la demande de l'un ou l'autre des parents
  (`donner_accord`, `demander_retrait`) ; création à la main pour commencer. Tablette : rien.
- **Sans accord**, `creer_code` refuse : aucune tablette n'est reliée, donc rien n'est envoyé. Le **retrait** enlève
  toutes les tablettes et les codes tout de suite ; les copies sont ensuite effacées à la main
  (`supabase/outils/effacer-apres-retrait.sql`).
- **Jamais** : nom de famille, adresse, PIN. **Taille** : 1 ligne.

### `parents` : qui est parent de quelle famille, avec quel rôle

| Colonne      | Type          | Rôle                         | Oblig. |
| ------------ | ------------- | ---------------------------- | ------ |
| `famille_id` | identifiant   | lien vers `familles`         | oui    |
| `compte_id`  | identifiant   | lien vers le compte Supabase | oui    |
| `role`       | texte         | `proprietaire` ou `parent`   | oui    |
| `ajoute_le`  | date et heure | ajout                        | oui    |

- **Clé primaire** : `famille_id` + `compte_id`. Au moins un propriétaire par famille.
- **Lit** : les parents de la famille. **Écrit** : le propriétaire. Tablette : rien.
- **Jamais** : mot de passe, e-mail (ils restent chez le service de comptes de Supabase), prénom.
- **Taille** : 2 lignes.

### `appareils` : les tablettes reliées

| Colonne                 | Type               | Rôle                                              | Oblig. |
| ----------------------- | ------------------ | ------------------------------------------------- | ------ |
| `id`                    | identifiant        | **clé primaire**                                  | oui    |
| `famille_id`            | identifiant        | lien vers `familles`                              | oui    |
| `compte_id`             | identifiant        | compte technique de la tablette, sans e-mail réel | oui    |
| `nom`                   | texte (40 au plus) | « Tablette du salon »                             | non    |
| `relie_le`, `relie_par` | date, identifiant  | quand, et avec le code de quel parent             | oui    |
| `vu_le`                 | date et heure      | dernier envoi                                     | non    |
| `retire_le`             | date et heure      | rempli = la tablette n'a plus aucun droit         | non    |

- **Lit** : les parents ; la tablette, sa propre ligne. **Écrit** : le serveur (liaison, dernier envoi) ; un parent
  peut seulement **retirer** la tablette.
- **Jamais** : PIN, clé secrète, jeton de connexion, numéro de série. **Taille** : 2 à 5 lignes.

### `appareil_enfants` : quelle tablette envoie quel enfant

| Colonne       | Type                      | Rôle                  | Oblig. |
| ------------- | ------------------------- | --------------------- | ------ |
| `appareil_id` | identifiant               | lien vers `appareils` | oui    |
| `famille_id`  | identifiant               | lien vers `familles`  | oui    |
| `enfant_gid`  | texte (4 à 40 caractères) | quel enfant           | oui    |

- **Clé primaire** : `appareil_id` + `enfant_gid`. Un enfant n'a qu'**une** tablette active dans sa famille.
- **Lit** : les parents ; la tablette, ses lignes. **Écrit** : le serveur, au moment de relier ou de retirer.
- **Jamais** : prénom. **Taille** : 2 à 8 lignes.

### `invitations` : le code qui permet de relier une tablette

| Colonne               | Type              | Rôle                                                 | Oblig. |
| --------------------- | ----------------- | ---------------------------------------------------- | ------ |
| `id`                  | identifiant       | **clé primaire**                                     | oui    |
| `famille_id`          | identifiant       | lien vers `familles`                                 | oui    |
| `empreinte_code`      | texte             | empreinte du code (on ne peut pas retrouver le code) | oui    |
| `cree_par`, `cree_le` | identifiant, date | qui, quand                                           | oui    |
| `expire_le`           | date et heure     | 10 minutes après                                     | oui    |
| `utilisee_le`         | date et heure     | rempli = code déjà servi                             | non    |

- **Lit** : personne en direct. **Écrit** : le serveur seulement, à la demande d'un parent.
- **Jamais** : le code en clair. **Taille** : quelques lignes, effacées après un jour.

### `copies` : la dernière copie de chaque enfant

| Colonne          | Type                   | Rôle                                                  | Oblig. |
| ---------------- | ---------------------- | ----------------------------------------------------- | ------ |
| `famille_id`     | identifiant            | lien vers `familles`                                  | oui    |
| `enfant_gid`     | texte                  | quel enfant                                           | oui    |
| `contenu`        | bloc de données (JSON) | fiche, plans, journées, étoiles, pièces, malus, défis | oui    |
| `version_format` | nombre entier          | format des données (3 aujourd'hui)                    | oui    |
| `appareil_id`    | identifiant            | quelle tablette l'a envoyée                           | oui    |
| `maj_le`         | date et heure          | posée par le serveur                                  | oui    |

- **Clé primaire** : `famille_id` + `enfant_gid`. Une seule ligne par enfant, **remplacée** à chaque envoi.
- **Lit** : les parents ; la tablette, ses enfants. **Écrit** : la tablette, ses enfants seulement. Un parent ne peut
  pas la modifier, mais peut la **supprimer** (droit à l'effacement).
- **Jamais** : PIN, clé ou adresse Firebase, mot de passe, les enfants non reliés.
- **Taille** : quelques dizaines de Ko par enfant ; limite 1 Mo.

### `demandes` : les décisions des parents à appliquer sur la tablette

| Colonne                    | Type                              | Rôle                                               | Oblig. |
| -------------------------- | --------------------------------- | -------------------------------------------------- | ------ |
| `id`                       | identifiant créé par le téléphone | **clé primaire** (empêche les doublons)            | oui    |
| `famille_id`, `enfant_gid` | identifiant, texte                | pour qui                                           | oui    |
| `type`                     | texte                             | `habitude`, `action`, `conversion`, `recompense`   | oui    |
| `decision`                 | texte                             | `accepter` ou `refuser`                            | oui    |
| `cible_id`                 | texte                             | la ligne en attente sur la tablette                | oui    |
| `pieces`                   | nombre entier (1 à 20)            | pour une bonne action acceptée                     | non    |
| `cree_par`, `cree_le`      | identifiant, date                 | quel parent, quand                                 | oui    |
| `expire_le`                | date et heure                     | 7 jours après                                      | oui    |
| `statut`                   | texte                             | `en_attente`, `appliquee`, `impossible`, `annulee` | oui    |
| `traitee_le`               | date et heure                     | réponse de la tablette                             | non    |

- Une seule demande en attente par ligne visée. Passé `expire_le`, la tablette l'ignore.
- **Lit** : les parents ; la tablette, celles de ses enfants. **Écrit** : un parent crée et annule ; la tablette ne
  change que `statut` et `traitee_le`.
- **Jamais** : PIN, nombre d'étoiles à ajouter (la tablette calcule).
- **Taille** : un été très actif, environ 1000 à 2000 lignes, soit moins de 1 Mo.

Les comptes eux-mêmes (e-mail, mot de passe chiffré) sont dans une partie gérée par Supabase, pas dans nos tables.

### Choix sur les tables (tranchés : recommandation retenue)

| N°  | Choix                                                     | Recommandation                                                                                    |
| --- | --------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| T1  | Une tablette par enfant, ou plusieurs ?                   | une seule : deux tablettes écraseraient leurs copies                                              |
| T2  | Comment saisir le code sur la tablette ?                  | 12 caractères à taper (QR en plus) : un lien scanné peut s'ouvrir hors de l'application installée |
| T3  | Garder l'historique des copies ?                          | non, seulement la dernière : moins de données, moins de place                                     |
| T4  | Copie en un seul bloc, ou détaillée en plusieurs tables ? | un bloc : pas de règle à recopier dans la base                                                    |
| T5  | Que faire des demandes traitées ?                         | les effacer après 30 jours                                                                        |
| T6  | Un compte peut-il être dans deux familles ?               | non pour l'instant                                                                                |
| T7  | Stocker un prénom pour les parents (« validé par… ») ?    | non                                                                                               |

## Tables de catalogues

Un **catalogue** est une liste de choix que le parent prépare : récompenses, bonnes actions, habitudes, motifs de
malus. Les 7 tables ci-dessus ne sont pas modifiées.

### Le sens s'inverse : ici, le parent est la source

| Données                                           | Qui est la source | L'autre            |
| ------------------------------------------------- | ----------------- | ------------------ |
| Copie d'un enfant (journées, pièces, demandes)    | **la tablette**   | les parents lisent |
| Catalogues (ce qu'on peut gagner, et à quel prix) | **les parents**   | la tablette lit    |

Un catalogue est un réglage de famille. La tablette n'écrit **jamais** dans ces tables.

### Colonnes communes aux quatre catalogues

| Colonne                     | Type               | Rôle                                                     | Oblig.      |
| --------------------------- | ------------------ | -------------------------------------------------------- | ----------- |
| `id`                        | identifiant        | **clé primaire**                                         | oui         |
| `famille_id`                | identifiant        | lien vers `familles`                                     | oui         |
| `enfant_gid`                | texte              | vide = tous les enfants ; rempli = cet enfant seulement  | non         |
| `local_id`                  | texte (40 au plus) | identifiant que l'application utilise, jamais réattribué | oui         |
| `titre_fr`, `titre_ar`      | texte              | les noms saisis par le parent ; au moins un des deux     | un des deux |
| `cle_origine`               | texte              | reconnaît un nom proposé au départ (`k` dans le code)    | non         |
| `actif`                     | oui / non          | non = masqué sans être effacé                            | oui         |
| `ordre`                     | nombre entier      | ordre d'affichage                                        | oui         |
| `modifie_par`, `modifie_le` | identifiant, date  | quel parent, quand                                       | oui         |

`local_id` est unique pour une famille et un enfant. Il faut le garder tel quel : une habitude cochée le jour même
est reconnue par lui. En changer permettrait de la cocher deux fois, donc de gagner deux fois les pièces.

### Colonnes propres à chaque table

| Table            | À quoi elle sert                           | Colonnes en plus                                                    | Titre | Nombre au plus                      |
| ---------------- | ------------------------------------------ | ------------------------------------------------------------------- | ----- | ----------------------------------- |
| `recompenses`    | ce que l'enfant échange contre des étoiles | `prix` 1 à 200 étoiles ; `dessin` (11 choix, facultatif)            | 60    | aucun dans le code : **30 proposé** |
| `bonnes_actions` | ce que l'enfant peut déclarer              | `pieces` 1 à 20 (2 par défaut)                                      | 60    | 12                                  |
| `habitudes`      | ce que l'enfant coche chaque jour          | `pieces` 1 à 20 (1 par défaut) ; `dessin` (un émoji, ⭐ par défaut) | 60    | 8                                   |
| `motifs_malus`   | les raisons proposées pour un malus        | `etoiles` 1 à 20 (2 par défaut) ; `enfant_gid` toujours vide        | 50    | 12, et 1 au moins                   |

Ces limites sont celles du code. Un malus **appliqué** peut valoir de 1 à 50, mais un **motif** du catalogue de 1 à 20.
Les nombres au plus valent pour la liste que voit un enfant : lignes communes et lignes à lui.

### `catalogues_etat` : quels catalogues sont gérés en ligne (table utile en plus)

| Colonne      | Type          | Rôle                                                             | Oblig. |
| ------------ | ------------- | ---------------------------------------------------------------- | ------ |
| `famille_id` | identifiant   | lien vers `familles`                                             | oui    |
| `enfant_gid` | texte         | quel enfant ; vide pour les motifs                               | non    |
| `genre`      | texte         | lequel des quatre catalogues                                     | oui    |
| `repris_le`  | date et heure | quand un parent a validé la reprise                              | oui    |
| `version`    | nombre entier | augmente à chaque changement : la tablette sait s'il faut relire | oui    |

Clé primaire : `famille_id` + `enfant_gid` + `genre` (avec une valeur réservée pour « tous »). Sans cette table, une
liste vide en ligne voudrait dire « tout effacer » aussi bien que « pas encore repris ».

### Qui lit, qui écrit, ce qui n'y est jamais

- **Lit** : les parents ; la tablette, les lignes communes et celles de ses enfants.
- **Écrit** : les deux parents. **Tablette : rien.** Personne : rien.
- **Jamais** : PIN, prénom en colonne, solde d'étoiles ou de pièces, demandes. Un titre libre peut contenir un prénom.
- **Taille** : une cinquantaine de lignes par enfant, moins de 50 Ko par famille.

### Ce qui reste dans la copie de chaque enfant

Les demandes de récompense et les récompenses obtenues, les bonnes actions et habitudes en attente ou validées
(les pièces gagnées), les conversions, les malus appliqués et les prix de défis. Chaque demande garde **le nom et le
prix du moment** : changer un catalogue ne change jamais des étoiles ou des pièces déjà demandées ou gagnées.

### À la liaison d'une tablette qui a déjà ses catalogues

1. La tablette garde ses listes et envoie sa copie, qui les contient.
2. Sur le téléphone, un parent choisit **« Reprendre les catalogues de cette tablette »**, les voit et confirme.
3. À partir de là, la tablette remplace ses listes par celles en ligne, après avoir mis les anciennes de côté une fois.
4. **Tant qu'un catalogue n'est pas repris, la tablette ne change rien.** Une liste vide en ligne n'efface donc rien.

Une tablette de remplacement pour un enfant déjà repris reçoit les listes en ligne.

**Hors ligne**, la tablette utilise les dernières listes reçues ; un changement arrive à la connexion suivante.
Une fois gérés en ligne, les catalogues **se modifient sur le téléphone** : l'espace parent de la tablette les montre
sans pouvoir les changer. Retirer la tablette lui rend la modification.

### Pièces par tâche et tâches libres

**Recommandation : pas de table.** `pcm` (pièces d'une mission hors liste) et les tâches libres font partie d'un
**plan** d'un enfant, avec ses dates et ses sourates. Les modifier à distance, c'est modifier les plans à distance :
un autre sujet. Elles restent dans la copie, où les parents les voient.

### Réponse à une demande de récompense (décision 9)

**Ajoutée** : le propriétaire a levé la décision 9 le 2026-12-23. La conception est dans
[conception-synchro-reglages.md](conception-synchro-reglages.md), section 8 (lot 1).

- Un type de demande de plus, `recompense`, avec `cible_id` = la demande en attente et `accepter` ou `refuser`
  (migration `20261223000006_demandes_recompense.sql`).
- La règle est dans `src/core/recompenses.js`, inchangée : les étoiles sont réservées dès la demande, accorder ne vérifie
  rien de plus.
- La copie d'un enfant dit ce que sa tablette sait appliquer (`contenu.reponses`), sans changer `VERSION_FORMAT`. Le
  téléphone ne montre « Accorder » et « Refuser » que si `recompense` y est. Sinon, il dit de recharger la tablette.
- **Ordre d'installation** : la migration d'abord, l'application ensuite. Sans elle, la base refuse la réponse et le
  téléphone affiche un message d'erreur ; rien n'est perdu.

### Tests pgTAP en plus

13. Un parent de la famille A ne lit ni n'écrit aucun catalogue de la famille B.
14. Une tablette lit les lignes communes et celles de ses enfants, pas celles d'un autre enfant.
15. Une tablette ne peut ni créer, ni modifier, ni supprimer une ligne de catalogue.
16. Une valeur hors limites (prix 0 ou 201, 21 pièces, titre trop long) est refusée.
17. Une ligne au-delà du nombre maximal est refusée.
18. Une tablette retirée ne lit plus rien ; supprimer la famille efface les catalogues.

Côté application : une liste vide en ligne n'efface rien, et une tablette reliée affiche ses catalogues sans les
modifier, en français et en arabe.

### Choix sur les catalogues (tranchés : recommandation retenue)

| N°  | Choix                                              | Recommandation                                                                                                                                             |
| --- | -------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| T8  | Un catalogue pour toute la famille ou par enfant ? | les deux possibles ; à la reprise, chaque liste reste propre à son enfant (rien ne change), le parent en rend ensuite certaines communes. Motifs : famille |
| T9  | Quand brancher les catalogues ?                    | **concevoir maintenant, brancher après le Ramadan (livraison 3, en mars)** pour tenir le gel du 8 février                                                  |

**Risques de T9** :

- pendant le Ramadan, les catalogues se changent seulement sur chaque tablette, comme aujourd'hui : les récompenses
  « spéciales Ramadan » sont à saisir avant le 8 février ;
- la conception pourra bouger après l'usage réel des livraisons 1 et 2 ;
- aucune donnée n'est perdue : les catalogues restent sur la tablette et voyagent dans la copie.

Brancher avant le Ramadan mettrait en jeu la date de la livraison 2.

### T10 : défis, malus et classement entre tablettes

**Tranché** : ils restent sur Firebase jusqu'à la Phase 4. Supabase ne sert ici qu'au suivi par les parents. La
copie d'un enfant contient ses malus et ses défis pour qu'ils les voient, sans synchroniser les tablettes entre elles.

## Le principe

- La **tablette de l'enfant reste la source**. Elle envoie une **copie** de son enfant à chaque enregistrement.
- Le parent **lit** les copies. Pour valider, il envoie une **demande** ; la tablette l'applique avec les fonctions
  actuelles. Aucune règle d'étoiles ne change.
- Seuls les parents ont un compte. La tablette a une identité technique, sans e-mail ni nom d'enfant.
- La clé « publishable » de l'application est publique : **la sécurité repose entièrement sur les règles de la base**.

## 1. Comptes parents

**Contrainte vérifiée** : l'envoi d'e-mails intégré à Supabase ne livre qu'aux membres de ton équipe Supabase, à
2 messages par heure, et n'est pas prévu pour la production. L'autre parent ne recevrait rien.

| Option                                     | Pour                                           | Contre                                                                                          |
| ------------------------------------------ | ---------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| **A. E-mail et mot de passe** (recommandé) | aucun e-mail à envoyer si tu crées les comptes | mot de passe oublié : lien envoyé depuis le tableau de bord (voir `docs/MISE-EN-PRODUCTION.md`) |
| B. Lien reçu par e-mail                    | pas de mot de passe                            | impossible sans brancher un service d'envoi (SMTP)                                              |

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
| Donner l'accord, demander le retrait               | oui                     | oui (un seul accord par famille)       |
| Inviter ou retirer un parent, supprimer la famille | oui                     | non                                    |

**Inviter l'autre parent** :

- **Maintenant (recommandé)** : tu crées son compte et tu le rattaches à la famille à la main. Aucun code à écrire.
- **Avant d'ouvrir à d'autres familles** : un code à usage unique créé dans l'application, valable 24 heures.

## 3. Règles d'accès par ligne (RLS)

La **RLS** est un filtre posé dans la base : chaque demande ne voit que les lignes qu'une règle autorise. Sans
règle, rien n'est visible. Une table **sans** RLS peut être lue avec la clé publique : ce ne doit jamais arriver.

Qui lit et qui écrit chaque table : voir « Les tables » plus haut.

Un test **pgTAP** (test écrit dans la base elle-même) par règle, lancé par la CI avant toute publication :

1. Toutes les tables ont la RLS activée.
2. Sans connexion, aucune lecture ni écriture.
3. Un compte sans famille ne voit rien et ne crée rien.
4. Un parent de la famille A ne voit ni ne modifie rien de la famille B.
5. Un parent non propriétaire ne peut ni inviter, ni retirer un parent, ni supprimer la famille.
6. Un parent ne peut ni créer ni modifier une copie (il peut la supprimer).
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

1. Le parent, sur son téléphone, choisit « Relier une tablette ».
2. Un code aléatoire de 12 caractères, trop long pour être deviné, s'affiche (avec un QR) : **usage unique,
   10 minutes**. La base n'en garde que l'empreinte.
3. Sur la tablette, dans l'espace parent, on tape le code et on **choisit les enfants** de cette tablette (le
   serveur ne les connaît pas encore).
4. La fonction vérifie le code, crée le compte technique de la tablette et brûle le code.
5. Le parent voit la tablette dans sa liste, avec la date du dernier envoi.

Une seule tablette active par enfant : en relier une nouvelle retire l'ancienne pour cet enfant. Dans le lien du
QR, le code est placé après le `#`, partie de l'adresse qui n'est pas envoyée aux serveurs.

**État** : le code s'affiche en texte, le QR n'est pas codé. Sur une tablette, l'appareil photo peut ouvrir le lien dans
un autre navigateur que l'application installée, qui a ses propres données : à essayer avant de l'ajouter.

**Retrait** : le parent retire la tablette ; chaque règle vérifie ce retrait, qui agit donc tout de suite.

**Si une tablette est volée**

- Le voleur voit ce que la tablette contient déjà, et le code parent y est enregistré en clair (F-10).
- En ligne, jusqu'au retrait : il peut lire les demandes en attente et écrire une fausse copie **de ses enfants
  seulement**. Il ne voit ni les autres enfants, ni les comptes parents, et ne peut rien valider à distance.
- Une copie vient donc d'un appareil qu'on ne contrôle pas : le téléphone du parent la vérifie (forme, taille) et
  échappe tous ses textes avant de l'afficher.

**Règle** : on ne se connecte jamais avec un compte parent sur une tablette d'enfant ; l'application le refuse.
**Exception (décidée le 2026-12-29)** : « Code parent oublié » vérifie une fois le mot de passe du compte. La session reste
en mémoire, est refermée aussitôt, et celle de la tablette n'est pas touchée (`src/sync/supabase/verifier-parent.js`).

## 5. Les demandes du parent

Une demande porte : un identifiant unique créé par le téléphone, l'enfant, le type (valider ou refuser une
habitude, une bonne action, une conversion ou une récompense), la ligne visée, le nombre de pièces, la date et l'expiration.

| Risque                                               | Protection                                                                                                 |
| ---------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Demande envoyée deux fois (réseau)                   | même identifiant : la base n'en garde qu'une                                                               |
| Les deux parents valident la même ligne              | une seule demande en attente par ligne ; le second voit « déjà fait »                                      |
| Déjà validé sur la tablette, ou décoché par l'enfant | la ligne n'est plus en attente : « appliquée » si le résultat est celui demandé, sinon « impossible »      |
| Appliquée, mais statut non renvoyé                   | la tablette relit le résultat dans ses données : la ligne déjà validée ne donne jamais de nouvelles pièces |
| Demande très ancienne                                | **expire après 7 jours**                                                                                   |
| Valeur anormale                                      | la tablette revérifie tout : 1 à 20 pièces, solde suffisant pour une conversion                            |

La validation prend effet **à la prochaine ouverture de l'application sur la tablette**. Le téléphone affiche donc
« en attente » jusque-là.

**État du code** : habitudes, bonnes actions et conversions sont faites (`src/core/reponses.js`,
`src/sync/supabase/envoi.js`). La tablette applique, enregistre, envoie sa copie, puis confirme : une étape qui échoue
est refaite au passage suivant (15 minutes au plus). Un parent peut annuler sa réponse tant qu'elle n'est pas appliquée.
Essayé avec succès par le propriétaire sur la version d'essai, avec le projet de test, le 2026-12-23. Les récompenses
sont codées depuis, pas encore essayées en ligne.

Une demande refusée disparaît de la copie. Pour afficher « Refusée » pendant 7 jours, le téléphone qui a répondu garde
dans `mesVacances.refus` le nom de la récompense, sans le prénom de l'enfant. Il l'efface à la déconnexion.

À savoir : si un parent répond à une récompense, un autre téléphone resté sur l'ancienne version ne sait pas afficher
cette réponse et son écran peut rester bloqué jusqu'à ce qu'on recharge l'application.

## 6. Données

**Copié** : pour chaque enfant relié, sa fiche (prénom ou surnom, genre, thème), ses plans et ses journées, ses
étoiles, récompenses, pièces, bonnes actions et habitudes, ses malus et les défis auxquels il participe.

**Jamais copié** : le code parent, la clé et l'adresse Firebase, les copies de secours, les autres enfants de la
tablette, aucune clé ni mot de passe.

**Tranché** : la fiche part avec le prénom ou surnom et les textes libres (titres d'histoires, notes) qui, avec
Firebase, ne quittaient pas la tablette. La [note RGPD](rgpd-note-courte.md) les cite.

**Taille** (offre gratuite : 500 Mo de base, 5 Go de trafic par mois). Une copie par enfant, **remplacée** à chaque
envoi. Les jeux de test font 0,5 à 2 Ko ; un plan bien rempli est estimé à quelques dizaines de Ko, et le pire cas
théorique (3000 lignes de pièces) à environ 500 Ko. Limite proposée : 1 Mo par copie. Le téléphone ne retélécharge
une copie que si sa date a changé.

**Supprimer un enfant** (migration 8, `effacer_enfant`) : l'un ou l'autre des parents efface en une fois sa copie, les
réponses, ses listes et sa liaison. Une tablette qui ne suit plus personne est retirée. Un parent n'écrit une réponse
ou un élément de liste que pour un enfant qui a une copie : un téléphone resté ouvert ne remet rien en ligne.

**Supprimer une famille** : une seule action du propriétaire efface copies, demandes, appareils, invitations et
parents ; puis les comptes (parents et tablettes) sont supprimés par une fonction du serveur.

**Adresse partagée** : toutes les pages de `abdomane.github.io` partagent le même stockage du navigateur, donc la
session du parent. Ne publie sous ce compte aucun autre site qui charge du code de tiers.

## 7. Sauvegardes avec l'offre gratuite

**Vérifié dans la documentation Supabase (2026-12-22)** :

- aucune sauvegarde automatique en offre gratuite (7 jours en offre Pro) ;
- Supabase recommande un export régulier avec `supabase db dump`, gardé ailleurs ;
- un projet gratuit est mis en pause après une semaine de faible activité.

**Essayé le 2027-01-01**, en local, avec des données inventées : `supabase db dump` seul ne sort que la structure, sans
aucune ligne. Avec `--data-only`, il sort les données, dont les comptes et leurs mots de passe hachés, et `private`. Il
demande Docker et écrit deux fichiers en clair, lus à deux instants différents. L'outil du dépôt le remplace : un seul
instantané, chiffré, et une restauration comparée table par table ([guide](../SAUVEGARDE-DE-LA-BASE.md)).

**Plan de secours** (recommandé pour la phase familiale) : la tablette reste la source. Si la base est perdue, on
recrée la structure à partir du dépôt, les deux comptes à la main, on relie les tablettes et elles renvoient leurs
copies. Seules les demandes en attente sont perdues. **La copie en ligne n'est pas une sauvegarde de la tablette**
tant qu'on ne sait pas la restaurer : garde la sauvegarde en texte actuelle.

## Décisions (validées le 2026-12-22)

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
| 9   | Demandes de récompenses à distance         | d'abord non ; **oui depuis le 2026-12-23** (conception-synchro-reglages.md, § 8)    |
| 10  | Sauvegardes                                | plan de secours maintenant ; offre Pro ou export avant d'ouvrir à d'autres familles |
| 11  | Service d'envoi d'e-mails                  | pas maintenant ; obligatoire avant d'ouvrir à d'autres familles                     |
| 12  | Double authentification GitHub et Supabase | l'activer                                                                           |
