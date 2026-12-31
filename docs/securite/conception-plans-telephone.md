# Conception : les plans de vacances depuis le mode parent (téléphone)

> **Document historique (2026-12-31).** Firebase est abandonné : défis et malus passent par Supabase depuis les
> migrations 11 et 12 ([ADR 0005](../adr/0005-une-seule-base.md)). La section 12 est donc dépassée ; les défis se
> créent sur le téléphone depuis la migration 15. Depuis la version 4 des données, le passé est acquis : plus aucun
> réglage ne recalcule les étoiles ni les pièces des jours passés (`src/core/acquis.js`, `docs/REGLES-METIER.md`).

**Statut : validée par le propriétaire le 2026-12-24 (les sept recommandations de la section 14). Les lots 0 à 4
sont publiés depuis le 2026-12-25 (PR 71).** La migration 9 (`20261224000009_plans.sql`) est installée en test et en
production. Écart avec les maquettes : tous les réglages d'un plan s'ouvrent dans
des fenêtres, pas des pages, car l'écran du téléphone est redessiné toutes les minutes.

Elle complète `conception-synchro-reglages.md`, dont elle reprend les règles : le premier arrivé en ligne gagne et
l'autre est prévenu, une ligne par élément, suppression masquée, résultats écrits par la tablette seule. Elle réunit
ses lots 4 (tâches, pièces par tâche) et 5 (plans), car les tâches font partie d'un plan.

## 1. En bref

- Depuis le téléphone, tu pourras créer, régler, renommer et retirer les plans, comme sur la tablette.
- **Une seule règle change**, avec ton accord : chaque journée gardera son objectif d'histoires (§ 3). Le reste
  des règles d'étoiles, de pièces et de badges ne change pas.
- Certains réglages recalculent les jours passés (c'est déjà vrai sur la tablette, sans rien dire). Le téléphone
  montrera l'effet **avant** d'enregistrer.
- Une ligne en ligne par plan, dans la table `reglages` qui existe déjà.
- Les journées faites, les récitations, les étoiles et les pièces restent écrites par la tablette seule.

## 2. Ce que le parent peut faire

| Action                                             | Tablette (comme aujourd'hui) | Téléphone (nouveau)     |
| -------------------------------------------------- | ---------------------------- | ----------------------- |
| Créer un plan (dates, activités, noms fr et ar)    | oui                          | oui                     |
| Créer le même plan pour plusieurs enfants          | enfants de cette tablette    | tous les enfants reliés |
| Renommer, même un plan terminé                     | oui                          | oui                     |
| Changer les dates                                  | oui                          | oui                     |
| Tâches : ajouter, retirer, remettre, ordre, libres | oui                          | oui                     |
| Pièces d'or par tâche hors liste (0 à 10)          | oui                          | oui                     |
| Histoires à lire par jour (1 à 6)                  | oui                          | oui                     |
| Sourate et versets à mémoriser                     | oui                          | oui                     |
| Versets par jour (normal, centre)                  | oui                          | oui                     |
| Planning : type de chaque journée                  | oui                          | oui                     |
| Sourates à réviser, nom de la révision             | oui                          | oui                     |
| Retirer un plan **sans aucune donnée**             | oui                          | oui                     |

**Reste sur la tablette :** valider une récitation, donner des étoiles bonus, saisir ou corriger une journée, la fiche
à imprimer, ajouter un enfant, les sauvegardes. Ce sont des résultats ou des actions, pas des réglages.

Détails :

- Un nouveau plan reprend les réglages du plan du jour de l'enfant (sourate, rythme, révision, tâches libres), sans le
  planning des journées, exactement comme la fonction `creer` actuelle.
- Pour plusieurs enfants : un plan indépendant par enfant, tout est vérifié avant, et un refus pour l'un annule tout et
  le nomme. Une tâche libre n'est créée que pour l'enfant qui l'a.
- Retirer : le dernier plan d'un enfant ne se retire pas. Si la tablette l'affiche, elle passe d'abord sur un autre.
- Le prénom, le genre et le thème sont rangés dans chaque plan mais appartiennent à la fiche de l'enfant : ils ne sont
  ni envoyés ni reçus avec le plan.

## 3. Modifier un plan en cours

### Ce qui se recalcule

Une journée passée garde **sa liste de tâches**. Elle ne garde pas le reste : l'objectif d'histoires, les dates, le type
de journée et les pièces par tâche sont relus au moment du calcul.

Essai avec les vraies règles de `src/core/`, sur un enfant inventé (plan de 14 jours, 9 jours remplis, 3 histoires par
jour, 63 étoiles, 9 journées complètes). La première ligne disparaît avec le lot 2 bis :

| Changement                              | Étoiles     | Journées complètes |
| --------------------------------------- | ----------- | ------------------ |
| Histoires par jour : 3 → 4              | **63 → 36** | **9 → 0**          |
| Fin du plan avancée à hier ou à ce jour | **63 → 48** | **9 → 4**          |
| Début du plan reculé de 3 jours         | 63          | 9 → 6              |
| Avant-hier passé en « Repos »           | 63 → 61     | 9 → 8              |
| Retirer la tâche Lecture                | 63          | 9                  |
| Nouvelle sourate, révision vidée        | 63          | 9                  |
| Fin repoussée d'une semaine             | 63          | 9                  |

- **Fin avancée** : le week-end de récitation se déplace avec la fin, et les jours qui le suivent deviennent des jours
  de révision, où la mémorisation déjà notée ne compte plus.
- **Pièces par tâche** (lu dans le code, sans effet dans cet essai) : les pièces des missions faites hors liste sont
  recalculées à toutes les dates. Si elles deviennent moins nombreuses que les pièces déjà converties, les étoiles de
  conversion baissent aussi.
- **Aujourd'hui** : une tâche ajoutée peut faire perdre la journée complète (2 étoiles) tant qu'elle n'est pas faite ;
  une tâche retirée après avoir été faite donne des pièces à la place de son étoile.
- **Badges** : un badge peut disparaître (journées complètes, tâche retirée). Il revient sans nouvelle fête.
- **Récompenses déjà demandées** : elles restent réservées ; les étoiles disponibles tombent au pire à 0.

### Options

| Option | Principe                                                                | Pour                          | Contre                                          |
| ------ | ----------------------------------------------------------------------- | ----------------------------- | ----------------------------------------------- |
| A      | Comme la tablette aujourd'hui, sans rien dire                           | le moins de code              | des étoiles disparaissent sans que tu le saches |
| **B**  | **Aperçu « avant → après » et confirmation quand quelque chose baisse** | règles inchangées, tu décides | l'aperçu date du dernier envoi de la tablette   |
| C      | Le passé est figé : chaque journée garde aussi ses réglages             | plus de surprise              | change les règles et le format des données      |
| D      | Le téléphone ne modifie que les plans à venir                           | aucun risque                  | on ne peut rien corriger pendant les vacances   |

**Retenu : B.** Le téléphone a déjà la copie complète de l'enfant et les mêmes règles de calcul : il calcule
étoiles, pièces, journées complètes et badges avant et après, et n'affiche la fenêtre que si quelque chose baisse
(maquette 5). Le bouton principal est « Ne rien changer ».

L'aperçu peut s'écarter du résultat : la tablette a pu enregistrer des journées depuis son dernier envoi, ou recevoir le
changement plusieurs jours après. La fenêtre donne donc l'heure de cet envoi.

**Cas à part (D2, validé) : chaque journée garde son objectif d'histoires.** C'est le seul changement de règle, sur
la tablette aussi ; il est codé à part (lot 2 bis).

- Comme la liste des tâches : la journée retient l'objectif en vigueur, un jour passé n'est plus recalculé, à la hausse
  comme à la baisse.
- Les journées déjà enregistrées prennent l'objectif en vigueur au moment de la mise à jour : la mise à jour ne
  change aucune étoile.
- Un téléphone resté sur l'ancienne version calcule à l'ancienne jusqu'à son rechargement.
- Avec le code : mettre à jour `CLAUDE.md` et `docs/REGLES-METIER.md`.

Les dates, le type de journée et les pièces par tâche continuent de recalculer le passé : l'aperçu les couvre.

**Sourate en cours** : si des versets sont notés ou une récitation validée, le téléphone pose la même question que la
tablette (« Nouvelle sourate ? »). La tablette range alors le certificat avec les anciennes récitations, comme
aujourd'hui.

## 4. Limites et plans terminés

| Élément               | Limite                        | Vérifiée par                                                          |
| --------------------- | ----------------------------- | --------------------------------------------------------------------- |
| Enfants               | 8                             | la tablette (l'enfant s'ajoute chez elle)                             |
| Plans par enfant      | 12                            | écran et base                                                         |
| Croisement de dates   | aucun entre plans d'un enfant | écran et base                                                         |
| Durée                 | 62 jours                      | écran et base                                                         |
| Tâches d'un plan      | 1 à 10                        | écran et base                                                         |
| Versets du programme  | 60                            | écran et base                                                         |
| Noms (plan, tâche)    | 40 caractères                 | écran et base                                                         |
| Tâches libres gardées | aucune limite dans le code    | base : 40, proposé (une tâche retirée reste rangée, pour la remettre) |

**Plan terminé** : lecture seule, on peut seulement le renommer. La base refuse à un parent tout autre changement. Elle
ne le refuse pas à la tablette, qui peut envoyer avec retard un réglage fait pendant le plan.

## 5. Modèle de données

La table `reglages` reçoit un genre de plus, `plan`. Pas de nouvelle table.

| Colonne      | Contenu pour un plan                                                                                          |
| ------------ | ------------------------------------------------------------------------------------------------------------- |
| `enfant_gid` | l'enfant                                                                                                      |
| `local_id`   | l'identifiant du plan (`pid`), jamais réattribué                                                              |
| `contenu`    | `t`, `ta`, `start`, `end`, `per`, `cdl`, `goal`, `tasks`, `cust`, `pcm`, `types`, `mem`, `rev` (nom et liste) |
| `actif`      | non = retiré. Le contenu est alors réduit aux dates : les noms et les sourates n'y restent pas                |
| `version`    | posée par la base, comme pour les listes                                                                      |

- **Jamais dans la ligne** : les journées (`d`), les récitations (`rec`, `old`), le prénom, le genre, le thème.
- **Une migration** : le genre `plan` dans la contrainte, sa validation (liste blanche des champs, bornes du § 4), une
  taille au plus (16 Ko proposés, à mesurer), et le contrôle de croisement dans le déclencheur existant, sous le même
  verrou.
- **La copie** ne change pas de forme : elle contient déjà tous les plans. Elle ajoute un drapeau `plans`, sans changer
  `VERSION_FORMAT`.

## 6. Droits d'accès

Les règles de la table `reglages` s'appliquent telles quelles.

| Qui                                   | Lire                     | Écrire                                                |
| ------------------------------------- | ------------------------ | ----------------------------------------------------- |
| Parents (accord donné, sans retrait)  | toute la famille         | les enfants qui ont une copie ; noms seuls si terminé |
| Tablette reliée                       | les plans de ses enfants | ajouter et modifier ceux de ses enfants, sans effacer |
| Tablette retirée, autre famille, rien | rien                     | rien                                                  |

La tablette gagne le droit d'écrire les plans en ligne. Un enfant qui passe le code parent (en clair, défaut F-10) peut
déjà les changer sur la tablette ; tu verras désormais « Modifié sur la tablette ».

## 7. Synchronisation, conflits et hors ligne

Le mécanisme à trois états des listes (`core/reglages.js`) est réutilisé : la tablette présente ses plans comme une
liste, comme elle le fait déjà pour les motifs de malus.

| Situation                                                   | Résultat                                                                |
| ----------------------------------------------------------- | ----------------------------------------------------------------------- |
| Même plan modifié des deux côtés                            | la version en ligne gagne (le plan entier), carte sur la tablette       |
| L'enfant coche pendant que tu modifies                      | aucun conflit : les journées ne sont pas dans la ligne                  |
| Retiré sur le téléphone, rempli entre-temps sur la tablette | le plan revient, avec un message. Aucune journée n'est perdue           |
| Deux plans aux mêmes dates créés chacun de son côté         | les deux restent sur la tablette, le sien marqué « pas envoyé » (D5)    |
| Modifié sur le téléphone, reçu après la fin du plan         | seule exception : la tablette ne prend que le nom et renvoie sa version |
| Deux plans déplacés dans un ordre qui les croise un instant | le premier envoi est refusé, puis repris au passage suivant             |
| Sauvegarde restaurée ou tablette remplacée                  | la version en ligne gagne, un plan retiré ne revient pas                |

Quand la tablette reçoit un changement, elle l'applique avec les mêmes fonctions que ses propres boutons : la liste du
jour est mise à jour, l'ancienne récitation est rangée, les 62 jours sont respectés. Elle attend si un parent est en
train de saisir.

**Hors ligne**

- **Téléphone** : modifier demande Internet, sans file d'attente. En cas d'échec, message, et la saisie reste dans
  l'écran pour réessayer.
- **Tablette** : elle travaille comme aujourd'hui et se met d'accord à la reconnexion.
- Tant que la copie ne montre pas le changement, le téléphone affiche « En attente de la tablette ».

## 8. Tablettes pas à jour

- Sans le drapeau `plans` dans la copie, le téléphone affiche « Rechargez la tablette » : lecture seule.
- Une ancienne tablette et un ancien téléphone ignorent les lignes `plan` (lu dans le code, à tester).
- Ordre d'installation : la migration d'abord, l'application ensuite ; projet de test, puis production, avec ton accord
  à chaque fois.
- Premier passage d'une tablette à jour : elle envoie ses plans, sans rien te demander.

## 9. Vie privée (note RGPD)

- Rien de nouveau n'est collecté : tout est déjà dans la copie.
- En revanche, des données sensibles sont désormais **aussi** dans `reglages` : sourates (caractère religieux), noms
  libres de plans et de tâches, dates des vacances et jours de centre de loisirs (habitudes de l'enfant).
- Suppression : `effacer_enfant` et l'effacement de la famille emportent déjà ces lignes. Un plan retiré ne garde que
  ses dates.
- À faire au lot 1 : ajouter les plans au paragraphe « listes » de `rgpd-note-courte.md`.

## 10. Tests

1. Les tests de caractérisation restent identiques. Lot 2 bis : un test de plus (changer l'objectif ne touche plus
   les jours passés).
2. Un plan passe en ligne et revient sans rien perdre ni inventer.
3. Chaque ligne du tableau du § 7.
4. **L'aperçu égale le résultat** : mêmes étoiles, pièces, journées et badges que la tablette après application.
5. Changement de sourate depuis le téléphone : le certificat est gardé.
6. Plan terminé : seul le nom change. Plusieurs enfants : un refus annule tout.
7. Base (pgTAP) : champs inconnus, bornes du § 4, croisement, 13e plan, autre famille, tablette d'un autre enfant,
   tablette retirée, effacement d'un enfant.
8. Ancienne version sur la tablette, puis sur le téléphone : ni erreur ni perte.
9. Chaque écran en français et en arabe à 390 px.
10. Essai réel avec deux appareils sur le projet de test avant toute publication.

## 11. Lots

| Lot   | Contenu                                                                                             | Ampleur               |
| ----- | --------------------------------------------------------------------------------------------------- | --------------------- |
| 0     | Sortir les modifications de plan de `ui/actions.js` vers `core/`, sans changer le comportement      | petit à moyen         |
| 1     | Migration, synchronisation tablette, messages, note RGPD. Le téléphone affiche les plans en lecture | grand, le plus risqué |
| 2     | Téléphone : créer (plusieurs enfants), renommer, dates, retirer, aperçu avant → après               | moyen à grand         |
| 2 bis | Chaque journée garde son objectif d'histoires (règle métier, D2)                                    | petit, à part         |
| 3     | Téléphone : tâches, pièces par tâche, histoires par jour                                            | moyen                 |
| 4     | Téléphone : sourate, versets, rythme, planning, révision                                            | moyen à grand         |

L'aperçu arrive aussi sur la tablette, avec les lots 2 et 3 (D3). Un lot, une PR vers `dev`, avec ses tests. Une
publication est possible après le lot 2.

**Poids** : le noyau mesurait 322,6 Ko sur 340 le 2026-12-24. Au lot 4 il en mesure 340,3 : le budget passe à 360 (D6), à
mesurer à chaque lot (voir D6).

## 12. Défis : ce qu'il faudra d'abord

Les défis passent encore par Firebase. Avant de les gérer depuis le téléphone, il faudra :

1. les ranger dans Supabase, au niveau de la famille, lisibles par toutes ses tablettes reliées ;
2. donner aux tablettes les scores du jour des autres participants : aujourd'hui une tablette ne peut pas lire la copie
   d'une autre (il faudrait une petite table de scores, avec le strict nécessaire) ;
3. décider qui clôt un défi et quand, pour que chaque prix reste donné une seule fois ;
4. reprendre les défis en cours, fixer la fin de Firebase et compléter la note RGPD.

Ce sera une conception à part.

## 13. Maquettes (390 px)

Enfants inventés. Les dessins sont des émojis de remplacement (le code utilisera `ill()` et les icônes de l'application) ;
les chiffres de la maquette 5 sont illustratifs.

![Six écrans en français](maquettes-plans/fr.png)

![Les mêmes écrans en arabe, de droite à gauche](maquettes-plans/ar.png)

La rubrique « Plans et programme », aujourd'hui grisée dans « Bientôt », remonte dans les réglages de l'enfant.

**Textes arabes neufs, à faire relire par un arabophone** (chacun sera une paire `L('français', 'arabe')`) :

| Français                                                                                          | Arabe proposé                                                        |
| ------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| En attente de la tablette                                                                         | بانتظار اللوحة                                                       |
| Terminé · lecture seule                                                                           | منتهية · للقراءة فقط                                                 |
| La récitation et les journées faites restent sur la tablette.                                     | يبقى التسميع والأيام المنجزة على اللوحة.                             |
| Les jours sur fond rose sont passés : les changer peut retirer des étoiles.                       | الأيام ذات الخلفية الوردية مضت: تغييرها قد ينقص النجوم.              |
| Ce changement retire des étoiles                                                                  | هذا التغيير ينقص النجوم                                              |
| Il recalcule aussi les jours passés d'Amira.                                                      | سيُعاد حساب أيام أميرة الماضية أيضًا.                                  |
| La récitation passe au week-end des 19 et 20 déc.                                                 | ينتقل التسميع إلى عطلة نهاية الأسبوع 19 و20 ديسمبر.                  |
| Nom et dates / Planning des journées                                                              | الاسم والتواريخ / برنامج الأيام                                      |
| Badge qui disparaît                                                                               | شارة ستختفي                                                          |
| Calculé avec le dernier envoi de la tablette, à 14:05.                                            | حُسب من آخر إرسال للوحة، الساعة 14:05.                                |
| Ne rien changer / Enregistrer quand même                                                          | إبقاء كل شيء / حفظ رغم ذلك                                           |
| Elle n'a pas encore la dernière version. Vous pouvez lire les plans, pas les modifier.            | لم تحصل اللوحة بعد على آخر إصدار. يمكنكم قراءة الخطط دون تعديلها.    |
| Pas envoyé : dates croisées                                                                       | لم تُرسَل: التواريخ متقاطعة                                            |
| La tablette a un autre plan aux mêmes dates. Sur la tablette, changez les dates de l'un des deux. | في اللوحة خطة أخرى بالتواريخ نفسها. غيّروا تواريخ إحداهما على اللوحة. |
| Ce plan est terminé : vous pouvez le relire et le renommer.                                       | هذه الخطة منتهية: يمكنكم الاطلاع عليها وإعادة تسميتها.               |

## 14. Décisions (validées le 2026-12-24 : recommandation retenue)

| N°  | Question                                                          | Retenu                                                                                        |
| --- | ----------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| D1  | Modifier un plan en cours : option A, B, C ou D (§ 3) ?           | **B** : aperçu avant → après, confirmation si quelque chose baisse                            |
| D2  | L'objectif d'histoires ne doit-il plus changer les jours passés ? | **Oui** (changement de règle), en lot à part ; les pièces par tâche restent ainsi             |
| D3  | Le même aperçu aussi sur la tablette ?                            | **Oui** : même calcul, et la tablette ne retire plus d'étoiles en silence                     |
| D4  | Une ligne en ligne par plan, ou une par rubrique du plan ?        | **Une par plan** : plus simple ; les deux côtés le modifient rarement en même temps           |
| D5  | Deux plans aux mêmes dates créés hors ligne de chaque côté ?      | **Garder les deux** sur la tablette, l'enfant reste sur le sien, tu corriges                  |
| D6  | Si le noyau dépasse 340 Ko ?                                      | **Passer à 360 Ko** ; charger les écrans parents à la demande compliquerait le service worker |
| D7  | Faut-il tout faire d'un coup ?                                    | **Non** : lots dans l'ordre, publication possible après le lot 2                              |

## 15. Non vérifié

- Seul l'effet des changements du § 3 a été calculé ; la perte d'étoiles liée aux pièces converties est lue dans le
  code, pas essayée.
- Rien n'est essayé sur une base ni entre deux appareils.
- La taille d'une ligne de plan et le poids des écrans ne sont pas mesurés.
- Les textes arabes n'ont pas été relus. Les maquettes sont des images, pas des écrans essayés.
