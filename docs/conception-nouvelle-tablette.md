# Conception : retrouver son enfant sur une nouvelle tablette

**Statut : les neuf choix sont validés par le propriétaire le 2027-01-01.** Les PR 1 (texte
et accord) et 2 (copie complète) du découpage sont codées. Les textes arabes restent à relire : l'accord porte sur les neuf
choix, pas sur eux.

Les maquettes sont dans [`docs/design/nouvelle-tablette/`](design/nouvelle-tablette/), avec des prénoms inventés et sans
vrai code.

## En bref

Une tablette est perdue, cassée ou remplacée. Un parent qui a un compte retrouve son enfant sur la nouvelle, avec ses
étoiles, ses pièces, ses plans et ses journées.

- **C'est possible sans rien perdre d'important.** La copie en ligne contient déjà presque tout. Il manque deux choses :
  la récitation que l'enfant a déclarée, et les sourates « déjà connues ».
- **Tout part du téléphone du parent.** Il choisit l'enfant, lit ce qui va se passer, et reçoit un code
  spécial, valable 10 minutes, une seule fois, pour cet enfant seulement. Il le tape sur la nouvelle tablette.
- **L'ancienne tablette s'arrête pour cet enfant.** Elle garde ses données, mais ne peut plus rien écraser en ligne.
- **Ce qui n'a pas été envoyé ne revient pas.** Le parent voit la date de la copie avant de dire oui.
- **Sans compte, rien ne change** : la sauvegarde en texte ou en fichier reste la seule solution.

Les neuf décisions sont à la [fin de la partie simple](#les-décisions-prises).

## Le parcours retenu (version A)

Téléphone : [français](design/nouvelle-tablette/1-telephone-fr.png),
[arabe](design/nouvelle-tablette/1-telephone-ar.png). Nouvelle tablette :
[français](design/nouvelle-tablette/2-nouvelle-tablette-fr.png),
[arabe](design/nouvelle-tablette/2-nouvelle-tablette-ar.png).

1. Sur le téléphone, « Tablettes et compte », puis « Changer de tablette ».
2. Le parent coche l'enfant qui change de tablette. Il voit la date de sa dernière copie.
3. Il lit ce que deviennent les deux tablettes. Si l'ancienne marche encore, on lui conseille de l'ouvrir d'abord avec
   Internet, pour envoyer les dernières journées.
4. Un code s'affiche.
5. Sur la nouvelle tablette, « Retrouver mon enfant » : il tape le code.
6. Il voit l'enfant, la date et les totaux, et vérifie que c'est le bon.
7. Il choisit un code parent à 4 chiffres pour cette tablette.
8. L'enfant est là, avec ses totaux. Le téléphone prévient : « Noura a changé de tablette ».

Tant que l'étape 7 n'est pas finie, rien ne change pour l'ancienne tablette.

Le même parcours s'ouvre depuis l'Espace parent d'une tablette déjà utilisée. Sur grand écran :
[français](design/nouvelle-tablette/6-grand-ecran-fr.png), [arabe](design/nouvelle-tablette/6-grand-ecran-ar.png).

### La version B, écartée

Le parent tape son adresse et son mot de passe sur la nouvelle tablette, puis choisit l'enfant
([français](design/nouvelle-tablette/5-version-b-fr.png), [arabe](design/nouvelle-tablette/5-version-b-ar.png)).

|                           | A : depuis le téléphone             | B : mot de passe sur la tablette |
| ------------------------- | ----------------------------------- | -------------------------------- |
| Appareils nécessaires     | deux (ou n'importe quel navigateur) | un seul                          |
| Mot de passe du parent    | jamais sur la tablette de l'enfant  | tapé sur la tablette de l'enfant |
| Règle déjà décidée        | respectée                           | une exception de plus            |
| Si quelqu'un vole l'accès | un enfant, pendant 10 minutes       | tout le compte                   |

Tu as décidé qu'on ne se connecte pas avec un compte parent sur une tablette d'enfant. La seule exception est « code
parent oublié ». B pourra s'ajouter plus tard, par-dessus A, si des parents n'ont pas de deuxième appareil.

## Ce qui revient, ce qui ne revient pas

| Donnée                                              | Aujourd'hui dans la copie | Proposition                            |
| --------------------------------------------------- | ------------------------- | -------------------------------------- |
| Étoiles, pièces, récompenses, bonus, prix des défis | oui                       | revient                                |
| Tous les plans et leurs journées, le passé acquis   | oui                       | revient                                |
| Habitudes, bonnes actions, demandes en attente      | oui                       | revient                                |
| Malus et coefficient, donc la dette                 | oui                       | revient                                |
| **Récitation déclarée** (« J'ai récité »)           | **non**                   | **à ajouter**                          |
| **Sourates « déjà connues »**                       | **non**                   | **à ajouter**                          |
| Défis                                               | en partie                 | redonnés par la base, pas par la copie |
| « Mon objectif » et le mot des bonus                | non                       | perdus, et le parent est prévenu       |
| Code parent, langue, décors                         | non, et cela reste ainsi  | choisis sur la nouvelle tablette       |

Pour « Mon objectif » et les mots, j'ai suivi la règle actuelle : ces textes intimes ne partent pas en ligne. Ils ne
rapportent aucune étoile.

### Ce que j'ai vérifié

J'ai fabriqué 400 enfants au hasard (un à trois plans, pièces, récompenses, malus). J'ai fait la copie, je l'ai relue
comme une nouvelle tablette, et j'ai comparé étoiles, détail, pièces, journées complètes et badges : le jour même, puis
trois jours plus tard, puis après confirmation de la récitation déclarée.

| Copie                | Le jour même                  | Trois jours après             | Après confirmation de la récitation                    |
| -------------------- | ----------------------------- | ----------------------------- | ------------------------------------------------------ |
| Celle d'aujourd'hui  | 142 enfants : badges en moins | 142 enfants : badges en moins | 280 enfants touchés, dont 221 avec des étoiles fausses |
| Avec les deux ajouts | **aucun écart**               | **aucun écart**               | **aucun écart**                                        |

C’est aussi le nombre d’enfants qui avaient une récitation déclarée. Reprendre une deuxième fois ne change rien non plus.
Cet essai est un script jetable : il n'est pas dans le dépôt, et deviendra un vrai test dans la première PR.

## Ce que devient l'ancienne tablette

Maquettes : [français](design/nouvelle-tablette/4-ancienne-tablette-fr.png),
[arabe](design/nouvelle-tablette/4-ancienne-tablette-ar.png).

- **Elle est en ligne** : au prochain échange, la base lui dit que l'enfant continue ailleurs. L'enfant voit « tu
  continues sur ta nouvelle tablette ». Les autres enfants de cette tablette ne changent pas.
- **Elle est hors ligne** : elle ne le sait pas encore, et l'enfant peut continuer à noter. Ces journées ne comptent pas.
- **Elle revient plus tard avec des journées jamais envoyées** : on ne mélange jamais les deux histoires, car des étoiles
  compteraient deux fois. Le parent voit combien d'étoiles sont restées sur l'ancienne, et peut donner un bonus.
- **Ses données ne sont pas effacées toutes seules.** Le parent peut en copier une sauvegarde ou retirer l'enfant.

**Un défaut d'aujourd'hui à fermer avant tout** : si l'ancienne tablette est reliée de nouveau avec un code ordinaire,
elle reprend l'enfant et remplace la copie en ligne par ses vieilles données, sans prévenir. La solution est un numéro de
reprise par enfant, qui augmente à chaque changement de tablette. Une tablette qui a un vieux numéro est refusée.

## Les cas particuliers

Maquettes : [français](design/nouvelle-tablette/3-cas-particuliers-fr.png),
[arabe](design/nouvelle-tablette/3-cas-particuliers-ar.png).

| Cas                                                 | Ce qui se passe                                                                                                                       |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Plusieurs enfants, un seul à reprendre              | Le parent coche. Les autres restent sur l'ancienne tablette, qui continue pour eux.                                                   |
| L'enfant a déjà été recréé à la main                | Les deux profils restent. On ne devine pas d'après le prénom. Le parent compare, puis peut en supprimer un.                           |
| Le même enfant est déjà là (sauvegarde restaurée)   | On montre les deux dates. Pour prendre la copie en ligne, le parent retire d'abord le profil d'ici ; une copie de secours est gardée. |
| Copie vieille de plusieurs jours                    | La date et « il y a 12 jours » s'affichent avant le oui.                                                                              |
| Application plus ancienne que la copie              | « Mettez l'application à jour ». Rien n'a bougé.                                                                                      |
| Copie envoyée par une ancienne version              | La reprise est possible, et l'écran dit ce qui manque (badges, récitation déclarée).                                                  |
| Accord retiré                                       | Pas de reprise. Si le parent redonne son accord dans les 7 jours, elle redevient possible.                                            |
| Données effacées                                    | Plus rien à retrouver en ligne : l'écran renvoie vers une sauvegarde.                                                                 |
| Enfant dans un groupe de familles                   | Il garde son identifiant : groupes, défis et malus le suivent, sans nouvelle invitation.                                              |
| Réseau coupé au milieu                              | On réessaie sans retaper le code. L'enfant n'est jamais sur deux tablettes, ni sur aucune.                                            |
| Déjà 8 enfants sur la nouvelle tablette             | Refus clair, avant de toucher à l'ancienne.                                                                                           |
| La nouvelle tablette est reliée à une autre famille | Refus : il faut d'abord la délier.                                                                                                    |

## Sécurité

- **Qui peut reprendre un enfant ?** Un parent connecté sur son téléphone, donc avec son mot de passe, **et** qui tient
  le code affiché. Les deux sont réunis, sans mot de passe sur la tablette.
- **Un code ordinaire ne suffit pas.** Le code de « Relier une tablette » ne permet ni de lire ni de déplacer un enfant.
- **Un code volé** ne sert que 10 minutes, une fois, et pour les enfants cochés. Le voleur verrait la copie de ces
  enfants (prénom, missions, sourates, étoiles) et l'ancienne tablette s'arrêterait. Le téléphone préviendrait, avec
  « Retirer ». **Retirer ne reprend pas ce qui a déjà été lu.** Il faudrait ensuite un nouveau code pour l'ancienne
  tablette.
- **Plus sûr encore** : demander un dernier « oui » sur le téléphone, comme pour l'invitation d'un autre parent. C'est
  une étape de plus, écartée pour le début (décision 3).
- **Le code parent à 4 chiffres** n'est jamais envoyé en ligne, et cela ne change pas. Sur une tablette neuve, le parent
  en choisit un. Sur une tablette déjà utilisée, le sien reste.

## Confidentialité : ce que cela change

- **Les deux ajouts** sont de même nature que ce que la politique annonce déjà (« ses sourates », ses missions). « Déjà
  connues » dit quand même un peu plus sur la pratique religieuse de l'enfant.
- **Le but change.** La politique dit que les données servent « seulement » à montrer le programme à distance, à répondre
  aux demandes et aux défis. Retrouver un enfant sur une autre tablette est un usage de plus. Ce mot « seulement » doit
  donc changer, même si l'on n'ajoutait aucune donnée.
- **Un nouvel accord est donc demandé** (décision 7). La politique promet : « si le sens de ce texte change, l'application
  vous demande un nouvel accord ». Conséquence : chaque parent doit accepter de nouveau, et son téléphone n'affiche plus
  ses enfants tant qu'il ne l'a pas fait.
- **Une seule demande**, faite avec cette fonction. Pour les rapports d'erreurs seuls
  ([PR 120](https://github.com/abdomane/HolidaysApp/pull/120)), le conseil donné au propriétaire est de ne pas redemander
  l'accord.
- La copie reste unique par enfant : toujours la dernière, jamais un historique. Aucune durée de conservation ne change.

## Sans compte

La sauvegarde en texte ou en fichier reste la seule solution. Un rappel peut aider, mais il ne doit pas gêner : une carte
dans l'Espace parent seulement, si la tablette n'est pas reliée, si l'enfant a au moins 7 jours notés, et si aucune
sauvegarde n'a été faite depuis 30 jours. « Plus tard » la cache 30 jours. L'enfant ne la voit jamais. Maquette : même
planche que l'ancienne tablette.

## Les décisions prises

Validées par le propriétaire le 2027-01-01.

| N°  | Sujet                                                | Décision                                                                           |
| --- | ---------------------------------------------------- | ---------------------------------------------------------------------------------- |
| 1   | Le parcours                                          | **Version A** : téléphone et code. La version B pourra s'ajouter plus tard.        |
| 2   | Ce qui s'ajoute à la copie                           | **La récitation déclarée et les sourates « déjà connues ».**                       |
| 3   | Un dernier « oui » sur le téléphone                  | **Pas au début** : le code est court, limité à l'enfant, et le téléphone prévient. |
| 4   | « Mon objectif » et les mots des bonus               | **Ils restent perdus**, et le parent en est prévenu.                               |
| 5   | Les journées jamais envoyées par l'ancienne tablette | **Jamais mélangées.** Le parent peut donner un bonus.                              |
| 6   | L'enfant recréé à la main                            | **Les deux profils restent**, puis on propose d'en supprimer un. Jamais de fusion. |
| 7   | Nouveau texte de confidentialité                     | **Un seul nouvel accord**, demandé avec cette fonction.                            |
| 8   | Rappel de sauvegarde sans compte                     | **Oui, en dernier.**                                                               |
| 9   | La règle « jamais d'en ligne »                       | **Une seule exception**, avec la limite ci-dessous.                                |

**La limite de la décision 9.** `CLAUDE.md` dit : « Les étoiles, pièces et journées ne viennent jamais d'en ligne ». La
reprise est la seule exception, et seulement si les trois conditions sont réunies :

- une seule fois : chaque code de reprise ne sert qu'une fois, et rien ne revient ensuite d'en ligne tout seul ;
- à la demande d'un parent ;
- sur une tablette où cet enfant n'est pas encore.

Le calcul des étoiles ne change pas.

**`CLAUDE.md` ne change pas maintenant** : la règle reste vraie tant que la reprise n'existe pas. Elle changera dans la PR
qui code la reprise (PR 5 du découpage). De même, « La déclaration n'est pas envoyée au téléphone » changera dans la PR qui
ajoute la déclaration à la copie (PR 2), sans être affichée sur le téléphone.

---

# Partie technique

État lu : `dev` à `139c6e3`, avec la migration 16. La 17 est celle du signalement des erreurs, la 18 celle de la connexion
en deux étapes de la page de l'administrateur, la 19 celle de l'invitation d'une famille : ici, ce serait la **20**, ou le
prochain numéro libre.

## La copie

- `copieEnfant` (`src/core/copie.js`) : ajouter `dem` à chaque plan (affiché et `pl`, avec `dem.f`) et `conn` à l'enfant.
- Ajouter une marque `reprise: 1`, sans monter `VERSION_FORMAT` : les téléphones d'avant continuent de lire. Sans la
  marque, la reprise prévient de ce qui manque. Marque ou format plus récents que l'application : mise à jour demandée.
- La lecture réutilise `lireCopie` et `normStore`. Une copie sans `acquis: true` (tablette d'avant la version 4) passe par
  `figer` avec le total du moment, comme à la mise à jour.
- Défis : la copie n'a pas tous leurs champs (`m`, `u`, `au`). Ne pas les restaurer ; `echanger_famille` les rend, et
  `awardPrizes` ne redonne pas un prix déjà dans `prix`. Malus : les appliquer tout de suite, sinon la dette manquerait
  jusqu'au premier échange.
- Taille mesurée sur des données fabriquées : 13 Ko pour un plan de 16 jours, 102 Ko pour 4 plans de 30 jours, 549 Ko
  pour 12 plans de 62 jours et 3000 gains. La base accepte 1 Mo.

**Ce qui retient la copie complète.** La base accepte tout accord non retiré, quelle que soit sa version, et une tablette ne
peut pas lire cette version. La PR 2 n'envoie donc rien de nouveau : `accordComplet` (`envoi.js`) vaut faux. La migration de
la PR 3 doit dire à la tablette, à chaque échange, si l'accord donné est `2027-01-e` ou plus récent, et non retiré. C'est
ce branchement qui commence l'envoi des copies complètes, et non la publication de la PR 2.

## La base (migration 20)

1. **Code de reprise.** `invitations` reçoit la liste des enfants visés. `creer_code_reprise(p_gids)` : parent de la
   famille, accord valable, copie présente pour chaque enfant ; même durée et même usage unique que `creer_code()`. Un code
   de reprise est refusé par la liaison ordinaire, et l'inverse aussi.
2. **Appairage.** `relier-tablette` accepte ce code sans enfant fourni (aujourd'hui 1 à 8 sont exigés). Il crée l'appareil
   avec un droit de reprise sur ces enfants, valable une heure. Rien ne change encore pour l'ancienne tablette.
3. **`apercu_reprise()`** rend les copies visées, et seulement elles.
4. **`reprendre(p_gids)`**, en une transaction : verrouille la famille, revérifie l'accord, déplace le rattachement, augmente
   le numéro de reprise, retire l'ancien appareil s'il n'a plus d'enfant, rend la copie et le numéro. Rappelée après une
   coupure, elle rend la même réponse.
5. **Table `reprises`** : `famille_id`, `enfant_gid`, `numero`, `le`. Aucune lecture directe. Elle s'ajoute à
   `private.donnees_en_ligne`, à `private.effacer_type` et à `effacer_enfant` : sinon, l'effacement automatique laisserait
   des traces.
6. **Numéro périmé refusé.** `relier_appareil` reçoit le numéro connu par la tablette pour chaque enfant. Plus petit que
   celui de la base : refus. Absent vaut 0, et un enfant jamais repris vaut 0 : rien ne change pour les familles
   actuelles.
7. **Écriture partie avant le transfert, arrivée après** : `dater_copie` revérifie le rattachement en le verrouillant.
8. **`etat_reprise()`** : une ancienne tablette, même retirée, apprend « déplacé le… », et non plus seulement « refusé ».
   À vérifier en codant : que sa session technique répond encore après son retrait.

## Les deux tablettes

- **Nouvelle** : numéro rangé hors des données et hors de la sauvegarde (clé `zahrati.reprises`). Ordre : aperçu, code
  parent, `reprendre`, enregistrement local, **puis** seulement premier envoi. Chaque écriture vérifie `aLaMain()`. Si
  l'enregistrement local échoue (place pleine), rien n'est envoyé et `reprendre` peut être rappelée.
- **Identifiant** : le `gid` est gardé. Le défaut F-04 (deux auteurs pour un enfant) est évité par le rattachement unique de
  la base et par le numéro.
- **Ancienne** : l'enfant est marqué « parti » localement : ni saisie, ni envoi, ni échange. « Retirer Noura d'ici » et
  « Tout effacer » ne doivent envoyer **aucun** retrait pour cet enfant : aujourd'hui, effacer une tablette encore reliée le
  sort de ses groupes et de ses défis.
- **Réponses du parent en attente** : la tablette les applique, envoie la copie, puis les confirme. La reprise garde cet
  ordre : une réponse ne compte ni deux fois ni zéro fois.

## Découpage en PR

Chaque PR se publie seule. Le bouton n'apparaît qu'à la cinquième, quand l'ancienne tablette est déjà protégée.

| PR  | Contenu                                                                   | Visible              |
| --- | ------------------------------------------------------------------------- | -------------------- |
| 1   | Texte de confidentialité et accord, avant d'envoyer toute nouvelle donnée | oui                  |
| 2   | `dem`, `conn` et la marque dans la copie, avec le test de preuve          | non                  |
| 3   | Migration 20, `relier-tablette`, tests SQL                                | non                  |
| 4   | Ancienne tablette : numéro, état « parti », retraits neutralisés          | seulement si déplacé |
| 5   | Nouvelle tablette et téléphone : tout le parcours                         | oui                  |
| 6   | Rappel de sauvegarde sans compte (décision 8)                             | oui                  |

La migration s'installe en production avant la publication de la PR 4. Entre la PR 3 et la PR 5, les tablettes
des familles qui ont donné le nouvel accord envoient des copies complètes : plus ce temps est long, plus la première reprise
sera sûre. À corriger avec la PR 5 : la phrase
« La copie en ligne n'est pas une sauvegarde » dans `docs/securite/conception-supabase.md` et
`docs/MISE-EN-PRODUCTION.md`, puis `aipd.md` et `rgpd-dossier.md`.

## Tests

- **La preuve** (`tests/unit/`) : pour 400 enfants fabriqués, copie puis reprise donnent les mêmes `stars()`,
  `detailEtoiles`, pièces, dette, journées complètes et badges ; le jour même, après trois minuits, après confirmation d'une
  déclaration. Un second test refuse tout nouveau champ de l'enfant qui ne serait ni dans la copie, ni dans une liste écrite
  « perdu exprès ».
- **SQL** : code d'un autre type, d'une autre famille, expiré, réutilisé ; accord retiré ; deux reprises en même temps ;
  `reprendre` rappelée ; ancien numéro refusé ; ancienne tablette incapable d'écrire la copie, les malus et les retraits ;
  plus rien après effacement.
- **Écrans** (`tests/e2e/`, français et arabe) : tout le parcours à deux tablettes ; coupure à chaque étape ; copie ancienne,
  incomplète, trop récente ; enfant recréé ; 8 enfants ; ancienne tablette en ligne et hors ligne.
- **À la main** : deux vraies tablettes, sur la version d'essai.

## Risques

| Risque                                                                                     | Réponse                                                             |
| ------------------------------------------------------------------------------------------ | ------------------------------------------------------------------- |
| La copie est lue sans que rien ne soit perdu, mais un champ ajouté plus tard est oublié    | Le second test de preuve                                            |
| Le parent relie la nouvelle tablette et recrée l'enfant, sans voir « Changer de tablette » | L'entrée du premier lancement et celle de l'Espace parent           |
| Une ancienne version de l'application continue d'écrire                                    | Le refus est dans la base, pas dans l'application                   |
| La base est perdue en même temps que la tablette                                           | La sauvegarde chiffrée de la base (`docs/SAUVEGARDE-DE-LA-BASE.md`) |
| Un parent reprend le mauvais enfant                                                        | L'aperçu avec prénom, date et totaux                                |

## Ce qui n'est pas vérifié

- Les règles de la base ont été lues dans les migrations. Aucune base en ligne n'a été ouverte, et aucune règle proposée n'a
  été essayée.
- L'essai relit la copie avec le code du téléphone. Le vrai code de reprise n'existe pas encore. Les copies envoyées par
  une tablette d'avant la version 4 n'ont pas été essayées.
- Les maquettes sont des écrans de l'application complétés à la main : aucun bouton nouveau ne fonctionne. Elles n'ont pas
  été montrées à un parent ni vues sur une vraie tablette.
- Les textes arabes neufs ne sont pas relus par un arabophone. L'accord du 2027-01-01 ne porte pas sur eux.

## Textes proposés

Ils ne sont pas dans l'application. Les prénoms et les nombres sont des exemples ; en arabe, les accords passeront par `G`
et `N`.

### Communs à plusieurs écrans

| Français                                                                                     | Arabe                                                                          |
| -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| Changer de tablette                                                                          | تغيير اللوحة                                                                   |
| Retrouver mon enfant                                                                         | استعادة بيانات طفلي                                                            |
| Retrouver Noura ici                                                                          | استعادة بيانات نورة هنا                                                        |
| Cochez ceux qui continuent sur la nouvelle tablette. Les autres ne changent pas.             | ضعوا علامة أمام من يواصل على اللوحة الجديدة. لا يتغيّر شيء بالنسبة إلى الآخرين. |
| Il y a 12 jours                                                                              | قبل 12 يومًا                                                                    |
| La nouvelle tablette repart de ce dernier envoi. Ce qui a été noté après n’est pas en ligne. | تنطلق اللوحة الجديدة من آخر إرسال. ما سُجّل بعده غير موجود على الإنترنت.         |

### Téléphone du parent

| Français                                                                                                 | Arabe                                                                                    |
| -------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Tablette perdue, cassée ou remplacée ? Votre enfant peut continuer sur une autre.                        | هل ضاعت اللوحة أو تعطّلت أو استُبدلت؟ يمكن لطفلكم أن يواصل على لوحة أخرى.                  |
| Continuer                                                                                                | متابعة                                                                                   |
| Annuler                                                                                                  | إلغاء                                                                                    |
| Ce qui va se passer                                                                                      | ماذا سيحدث؟                                                                              |
| Sur la nouvelle tablette                                                                                 | على اللوحة الجديدة                                                                       |
| Noura retrouve ses étoiles, ses pièces et ses plans, comme au dernier envoi : jeu. 24 déc., 11:30.       | تستعيد نورة نجومها وعملاتها وخططها كما كانت عند آخر إرسال: الخميس 24 ديسمبر، 11:30.      |
| Sur l’ancienne tablette                                                                                  | على اللوحة القديمة                                                                       |
| Noura s’arrête. Ce qui y est noté ensuite ne compte plus.                                                | تتوقف نورة عليها. ما يُسجَّل بعد ذلك لا يُحتسب.                                              |
| L’ancienne fonctionne encore ? Ouvrez-la d’abord avec Internet : ses dernières journées seront envoyées. | هل ما زالت اللوحة القديمة تعمل؟ افتحوها أولًا مع الاتصال بالإنترنت: ستُرسَل أيامها الأخيرة. |
| Rien ne change tant que le code n’est pas utilisé.                                                       | لا يتغيّر شيء ما دام الرمز لم يُستعمل.                                                     |
| Afficher le code                                                                                         | إظهار الرمز                                                                              |
| Code pour la nouvelle tablette                                                                           | رمز اللوحة الجديدة                                                                       |
| Valable jusqu’à 12:10, une seule fois, pour Noura seulement.                                             | صالح حتى 12:10، ولمرة واحدة، ولنورة فقط.                                                 |
| Sur la nouvelle tablette, ouvrez zahrati.app.                                                            | على اللوحة الجديدة، افتحوا zahrati.app.                                                  |
| Touchez « Retrouver mon enfant ».                                                                        | المسوا «استعادة بيانات طفلي».                                                            |
| Tapez ce code.                                                                                           | اكتبوا هذا الرمز.                                                                        |
| Ne donnez ce code à personne : il donne accès aux données de Noura.                                      | لا تعطوا هذا الرمز لأحد: فهو يتيح الوصول إلى بيانات نورة.                                |
| C’est fait                                                                                               | تمّ                                                                                       |
| Noura a changé de tablette                                                                               | انتقلت نورة إلى لوحة جديدة                                                               |
| Aujourd’hui, 12:04                                                                                       | اليوم، 12:04                                                                             |
| Ce n’est pas vous ? Retirez la nouvelle tablette : elle ne recevra plus rien.                            | لستم أنتم؟ أزيلوا اللوحة الجديدة: لن تتلقى شيئًا بعد ذلك.                                 |
| C’est bien moi                                                                                           | نعم، أنا                                                                                 |
| Retirer                                                                                                  | إزالة                                                                                    |

### Nouvelle tablette

| Français                                                                                                                  | Arabe                                                                                                   |
| ------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| Zahrati était déjà sur une autre tablette                                                                                 | كانت «زهرتي» على لوحة أخرى                                                                              |
| Sur votre téléphone, dans « Tablettes et compte », choisissez « Changer de tablette ». Un code s’affiche.                 | على هاتفكم، في «اللوحات والحساب»، اختاروا «تغيير اللوحة». يظهر رمز.                                     |
| Code affiché sur votre téléphone                                                                                          | الرمز الظاهر على هاتفكم                                                                                 |
| Retour                                                                                                                    | رجوع                                                                                                    |
| Pas de compte parent ? Utilisez une sauvegarde : créez d’abord un profil, puis « Réglages et sauvegarde ».                | ليس لديكم حساب؟ استعملوا نسخة احتياطية: أنشئوا ملفًا أولًا، ثم «الإعدادات والنسخ الاحتياطي».              |
| C’est bien votre enfant ?                                                                                                 | هل هذا طفلكم؟                                                                                           |
| étoiles disponibles                                                                                                       | النجوم المتاحة                                                                                          |
| pièces d’or                                                                                                               | العملات الذهبية                                                                                         |
| journées complètes                                                                                                        | الأيام المكتملة                                                                                         |
| Plan en cours : Vacances de Noël. Dernière journée notée : jeudi 24 décembre.                                             | الخطة الحالية: عطلة الشتاء. آخر يوم مسجَّل: الخميس 24 ديسمبر.                                             |
| L’ancienne tablette s’arrêtera pour Noura. Ce qui n’y a pas été envoyé ne reviendra pas.                                  | ستتوقف اللوحة القديمة بالنسبة إلى نورة. ما لم يُرسَل منها لن يعود.                                        |
| Choisissez un code parent                                                                                                 | اختاروا رمز الوالدين                                                                                    |
| Il ouvre l’Espace parent sur cette tablette. L’ancien code n’est jamais envoyé en ligne : reprenez le même ou changez-en. | يفتح ركن الوالدين على هذه اللوحة. الرمز القديم لا يُرسَل أبدًا عبر الإنترنت: استعملوا الرمز نفسه أو غيّروه. |
| Code parent à 4 chiffres                                                                                                  | رمز الوالدين من 4 أرقام                                                                                 |
| Le même code, encore une fois                                                                                             | الرمز نفسه مرة أخرى                                                                                     |
| Noura est de retour !                                                                                                     | عادت نورة!                                                                                              |
| Tout est là, comme au dernier envoi.                                                                                      | كل شيء هنا، كما كان عند آخر إرسال.                                                                      |
| L’ancienne tablette est arrêtée pour Noura.                                                                               | توقفت اللوحة القديمة بالنسبة إلى نورة.                                                                  |
| Ses défis reviennent dans un instant. « Mon objectif » et les mots des bonus restaient sur l’ancienne tablette.           | ستعود تحدياتها بعد لحظات. أما «هدفي» ورسائل النجوم الإضافية فكانت على اللوحة القديمة فقط.               |
| C’est parti !                                                                                                             | هيا بنا!                                                                                                |

### Cas particuliers

| Français                                                                                                    | Arabe                                                                                       |
| ----------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| Retrouver un enfant                                                                                         | استعادة بيانات طفل                                                                          |
| Un enfant suivi sur une autre tablette peut continuer ici. Il s’ajoute à ceux qui sont déjà là.             | يمكن لطفل متابَع على لوحة أخرى أن يواصل هنا. يُضاف إلى الأطفال الموجودين.                     |
| J’ai un code                                                                                                | لديّ رمز                                                                                     |
| Un autre profil pour le même enfant ?                                                                       | هل يوجد ملف آخر للطفل نفسه؟                                                                 |
| Cette tablette avait déjà un profil. Les étoiles des deux ne s’additionnent pas.                            | كان على هذه اللوحة ملف من قبل. لا تُجمع نجوم الملفين.                                        |
| Profil retrouvé aujourd’hui · 42 étoiles                                                                    | استُعيد اليوم · 42 نجمة                                                                      |
| Profil créé ici le 22 déc. · 3 étoiles                                                                      | أُنشئ هنا يوم 22 ديسمبر · 3 نجوم                                                             |
| Garder les deux                                                                                             | الاحتفاظ بالملفين                                                                           |
| Supprimer celui créé ici                                                                                    | حذف الملف المُنشأ هنا                                                                        |
| La connexion a coupé                                                                                        | انقطع الاتصال                                                                               |
| Rien n’est perdu. Vérifiez Internet, puis réessayez : le code n’est pas à retaper.                          | لم يضع شيء. تحققوا من الإنترنت ثم أعيدوا المحاولة: لا حاجة إلى كتابة الرمز من جديد.         |
| Réessayer                                                                                                   | إعادة المحاولة                                                                              |
| Plus tard                                                                                                   | لاحقًا                                                                                       |
| Mettez l’application à jour                                                                                 | حدّثوا التطبيق                                                                               |
| L’ancienne tablette avait une version plus récente. Rechargez, puis continuez : rien n’a changé pour Noura. | كان على اللوحة القديمة إصدار أحدث. أعيدوا التحميل ثم تابعوا: لم يتغيّر شيء بالنسبة إلى نورة. |
| Recharger                                                                                                   | إعادة التحميل                                                                               |
| Il n’y a plus rien à retrouver en ligne pour Noura : ses données ont été effacées.                          | لم يعد هناك ما يُستعاد من الإنترنت لنورة: حُذفت بياناتها.                                     |
| Si vous avez gardé une sauvegarde, restaurez-la sur la tablette, dans « Réglages et sauvegarde ».           | إن كنتم قد احتفظتم بنسخة احتياطية، فاسترجعوها على اللوحة في «الإعدادات والنسخ الاحتياطي».   |
| J’ai compris                                                                                                | فهمت                                                                                        |

### Ancienne tablette et rappel

| Français                                                                                                              | Arabe                                                                                      |
| --------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| Noura, tu continues sur ta nouvelle tablette                                                                          | نورة، أنتِ تواصلين على لوحتك الجديدة                                                        |
| Ici, tes étoiles ne bougent plus.                                                                                     | هنا، لم تعد نجومك تتغيّر.                                                                   |
| Choisir un autre enfant                                                                                               | اختيار طفل آخر                                                                             |
| Noura continue ailleurs                                                                                               | نورة تواصل على لوحة أخرى                                                                   |
| Depuis le jeudi 24 décembre, 12:04, Noura utilise une autre tablette. Ses données restent ici, mais ne comptent plus. | منذ الخميس 24 ديسمبر، 12:04، تستعمل نورة لوحة أخرى. تبقى بياناتها هنا، لكنها لم تعد تُحتسب. |
| 2 journées notées ici n’ont pas été envoyées (9 étoiles). Vous pouvez donner un bonus sur la nouvelle tablette.       | يومان مسجَّلان هنا لم يُرسَلا (9 نجوم). يمكنكم منح نجوم إضافية على اللوحة الجديدة.             |
| Copier la sauvegarde                                                                                                  | حفظ نسخة احتياطية                                                                          |
| Retirer Noura d’ici                                                                                                   | إزالة نورة من هنا                                                                          |
| Ce n’est pas vous ? Sur votre téléphone, retirez la nouvelle tablette.                                                | لستم أنتم؟ أزيلوا اللوحة الجديدة من هاتفكم.                                                |
| Pensez à une sauvegarde                                                                                               | لا تنسوا النسخة الاحتياطية                                                                 |
| Les données de vos enfants sont seulement sur cette tablette. Si elle se perd, elles se perdent aussi.                | بيانات أطفالكم على هذه اللوحة فقط. إن ضاعت، ضاعت معها.                                     |
