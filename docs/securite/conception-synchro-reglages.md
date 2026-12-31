# Conception : synchroniser les réglages entre le mode parent et la tablette

> **Document historique (2026-12-31).** Firebase est abandonné : défis et malus passent par Supabase depuis les
> migrations 11 et 12 ([ADR 0005](../adr/0005-une-seule-base.md)). Les plans (lots 4 et 5) et la sortie de Firebase
> (lot 6) sont codés et publiés.

**Statut : validée par le propriétaire le 2026-12-23 (les sept choix de la section 11). Lots 1 à 3 publiés
le 2026-12-25 (PR 71). Les migrations 6 (réponses aux récompenses) et 7 (`20261224000007_reglages.sql`, les listes) sont
installées en test et en production.**

Demande du propriétaire : les réglages parents restent accessibles **dans les deux modes** (tablette et mode parent), et
une synchronisation les garde identiques. Ajouter un enfant et les sauvegardes restent sur la tablette.

Ce document complète `conception-supabase.md`. Il y remplace une règle : la partie « Tables de catalogues » prévoyait la
tablette en **lecture seule** ; ici elle peut aussi modifier.

## 1. En bref

- La tablette envoie déjà ses réglages au téléphone (dans la copie). Il manque le retour.
- Les **réglages** vont dans les deux sens. Les **résultats** restent écrits par la tablette seule.
- Une ligne en ligne par élément (une récompense, une habitude), avec un **numéro de version**.
- Si le même élément change des deux côtés, **le premier arrivé en ligne gagne** et l'autre appareil le signale.
- Aucune règle d'étoiles, de pièces ou de malus ne change.

## 2. Ce qui se synchronise, et ce qui ne se synchronise pas

| Sorte               | Contenu                                                                             | Qui écrit           |
| ------------------- | ----------------------------------------------------------------------------------- | ------------------- |
| Réglages            | récompenses, habitudes, bonnes actions, motifs de malus (noms, prix, dessin, ordre) | tablette et parents |
| Réglages, plus tard | tâches, pièces par tâche, plans                                                     | tablette et parents |
| Résultats           | journées faites, étoiles, pièces, demandes, récompenses obtenues                    | **tablette seule**  |
| Réponses            | oui ou non d'un parent à une demande (table `demandes`, déjà en service)            | parents             |
| Jamais en ligne     | code parent, clé et adresse Firebase                                                | personne            |

Les résultats ne vont jamais dans les deux sens : c'est ce qui empêche de compter deux fois des étoiles ou des pièces.

## 3. La table `reglages`

Une seule table remplace les quatre tables de catalogues prévues : le code de synchronisation est le même pour tous les
genres, et les tâches et les plans pourront y entrer sans nouvelle migration de structure.

| Colonne                                       | Type                     | Rôle                                                                   |
| --------------------------------------------- | ------------------------ | ---------------------------------------------------------------------- |
| `famille_id`                                  | identifiant              | lien vers `familles` (effacement en cascade)                           |
| `enfant_gid`                                  | texte                    | quel enfant                                                            |
| `genre`                                       | texte                    | `recompense`, `habitude`, `bonne_action`, `motif`, `plan` ou `coef`    |
| `local_id`                                    | texte, 40 au plus        | identifiant utilisé par l'application, jamais réattribué               |
| `contenu`                                     | JSON, taille limitée     | titres français et arabe, prix ou pièces, dessin, clé d'origine, ordre |
| `actif`                                       | oui ou non               | non = supprimé (la ligne reste, pour que l'autre appareil le sache)    |
| `version`                                     | entier                   | augmenté par la base à chaque écriture                                 |
| `modifie_le`, `modifie_depuis`, `modifie_par` | date, texte, identifiant | posés par la base, pas par l'appareil                                  |

- **Clé primaire :** `famille_id` + `enfant_gid` + `genre` + `local_id`.
- **Écriture sûre :** une modification indique la version qu'elle a lue. Si la version en ligne a avancé, la base ne
  change rien et l'appareil relit. (Filtre `version=eq.N` à essayer sur le projet de test.)
- **Identifiants :** ceux de départ sont courts (`r1`, `ha1`, `b1`), les nouveaux sont fabriqués à partir de l'heure.
  Ils sont gardés tels quels. Pour une habitude, c'est ce qui empêche de la cocher et la payer deux fois.
- **Coefficient des malus (migration 10) :** une seule ligne par famille (`enfant_gid = FAMILLE`, genre et
  identifiant `coef`, contenu `{"c": 0, 0.5 ou 1}`), avec les mêmes accès que les malus : les parents et toutes les
  tablettes de la famille. Comme pour les malus, la base ne distingue pas l'enfant du parent sur une tablette ; seul
  le code parent de l'application protège le réglage. Une tablette qui ne l'a jamais réglé n'envoie rien.

## 4. Comment la tablette se synchronise

La tablette garde, à part des données des enfants, **ce qu'elle a vu la dernière fois** de chaque élément (version et
contenu). En comparant trois choses (la tablette, ce dernier état vu, la base), elle sait qui a changé quoi. Sans ce
repère, elle ne peut pas distinguer « supprimé ici » de « ajouté là-bas », car le code actuel efface sans laisser de
trace.

| Sur la tablette    | En ligne                   | Résultat                                                             |
| ------------------ | -------------------------- | -------------------------------------------------------------------- |
| inchangé           | inchangé                   | rien                                                                 |
| modifié            | inchangé                   | envoyer                                                              |
| inchangé           | modifié                    | recevoir                                                             |
| modifié            | modifié, même contenu      | rien à dire                                                          |
| modifié            | modifié, contenu différent | la version en ligne gagne, message sur la tablette                   |
| supprimé           | inchangé                   | envoyer `actif = non`                                                |
| supprimé           | modifié                    | l'élément revient, message                                           |
| nouveau            | absent                     | créer en ligne                                                       |
| absent, jamais vu  | actif                      | ajouter sur la tablette                                              |
| présent, jamais vu | présent                    | la version en ligne gagne (tablette remplacée, sauvegarde restaurée) |

- **Premier passage :** si rien n'existe en ligne pour cet enfant, la tablette envoie ses listes. Aucune étape
  « reprendre les listes » n'est nécessaire.
- **Avant la première réception,** la tablette met ses anciennes listes de côté une fois (copie de secours).
- **Quand :** après chaque enregistrement (environ 4 s, comme la copie), toutes les 15 minutes (`src/sync/rythme.js`) et au retour dans
  l'application. **Hors ligne,** la tablette travaille comme aujourd'hui et envoie à la reconnexion.

## 5. Côté téléphone du parent

- Modifier demande Internet : pas de file d'attente sur le téléphone. En cas d'échec, un message et rien ne change.
- Si l'élément a changé entre-temps : « modifié depuis un autre appareil », puis la version actuelle s'affiche.
- Un élément changé sur la tablette porte la mention « modifié sur la tablette, le… ».
- L'écran « Suivi des enfants » tient sur une page : il lui faut, **par enfant**, un menu de rubriques. La session
  « designer » dessine cet écran avant le code.
- Tant qu'une tablette n'a pas été rechargée, le téléphone affiche « Rechargez la tablette » et ne modifie rien. La
  copie dira que la tablette sait synchroniser, **sans changer `VERSION_FORMAT`** : un téléphone resté sur l'ancienne
  version refuserait sinon de la lire.

## 6. Limites et règles

| Élément        | Limite                                                              |
| -------------- | ------------------------------------------------------------------- |
| Habitudes      | 8 au plus, 1 à 20 pièces                                            |
| Bonnes actions | 12 au plus, 1 à 20 pièces                                           |
| Récompenses    | 1 à 200 étoiles ; le code n'a pas de nombre maximal, **30 proposé** |
| Titres         | 60 caractères, français ou arabe                                    |

- Ces limites sont vérifiées **aussi par la base**, pas seulement par l'écran.
- Si les deux côtés ajoutent un élément et dépassent la limite, l'élément en trop reste sur la tablette avec la mention
  « pas envoyé : liste pleine », et part quand une place se libère. Rien n'est effacé en silence.
- Changer un nom ou un prix ne change jamais des étoiles ou des pièces déjà demandées ou gagnées : chaque demande garde
  le nom et le prix du moment.

## 7. Sécurité et vie privée

| Qui                                   | Lire                            | Écrire                                                         |
| ------------------------------------- | ------------------------------- | -------------------------------------------------------------- |
| Parents                               | toute la famille                | toute la famille                                               |
| Tablette reliée                       | les réglages de **ses** enfants | ajouter et modifier ceux de ses enfants, sans effacer de ligne |
| Tablette retirée, compte sans famille | rien                            | rien                                                           |

- La tablette gagne un **droit d'écriture** qu'elle n'avait pas dans la conception précédente. Un enfant qui passe le
  code parent (enregistré en clair sur la tablette, défaut F-10) peut donc changer un prix visible sur ton téléphone.
  Parades : la mention « modifié sur la tablette », et tu peux corriger de ton côté.
- Rien de nouveau n'est collecté : ces titres et prix partent déjà dans la copie. La base devient en revanche le point
  d'échange : la note RGPD est à compléter (`rgpd-note-courte.md`).

## 8. Réponse aux demandes de récompense

C'est la seule demande d'enfant à laquelle on ne répond pas encore à distance.

- La table `demandes` accepte un type de plus, `recompense` (migration et tests de la base).
- La règle « accorder une récompense » passe de `src/ui/actions.js` vers `src/core/`, **sans changer**, pour que la
  tablette l'applique sans écran. Comme aujourd'hui, les étoiles sont réservées dès la demande : aucune vérification
  n'est ajoutée. Si la demande n'existe plus (déjà traitée sur la tablette), la réponse ne change rien.

## 9. Ordre de travail

| Lot | Contenu                                                                     | Quand            |
| --- | --------------------------------------------------------------------------- | ---------------- |
| 1   | Répondre aux demandes de récompense                                         | avant le Ramadan |
| 2   | Le mécanisme de synchronisation, avec la seule liste des récompenses        | avant le Ramadan |
| 3   | Habitudes, bonnes actions, et motifs de malus (une seule liste par famille) | avant le Ramadan |
| 4   | Tâches, pièces par tâche                                                    | après            |
| 5   | Plans (dates, jours, sourate, révision) : **conception à part**             | après            |
| 6   | Malus appliqués et défis, une fois sortis de Firebase                       | en dernier       |

- Un lot, une PR vers `dev`, avec ses tests en arabe. La base change sur le projet de test d'abord, puis en production,
  avec ton accord à chaque fois.
- **Repli :** un lot qui n'est pas fiable le 1er février sort de la publication. Gel le 8 février.
- La refonte d'écran est déjà dans `dev` : la prochaine publication l'emportera avec ces lots.

## 10. Tests à écrire

1. Le même élément modifié des deux côtés : la version en ligne gagne et la tablette le dit.
2. Deux éléments ajoutés de chaque côté : les deux sont gardés.
3. Supprimé d'un côté, modifié de l'autre.
4. Tablette hors ligne plusieurs jours, puis reconnectée : aucune journée, étoile ni pièce perdue.
5. Sauvegarde restaurée et tablette remplacée : un élément supprimé ne revient pas.
6. Limites dépassées ; tablette retirée ; une famille ne voit jamais une autre (pgTAP).
7. Ancienne version sur la tablette, puis sur le téléphone : aucune erreur, aucune perte.
8. Chaque écran en français et en arabe à 390 px.

## 11. Décisions (validées le 2026-12-23 : recommandation retenue)

| N°  | Choix                                                                        | Ma recommandation                                     |
| --- | ---------------------------------------------------------------------------- | ----------------------------------------------------- |
| S1  | Même élément changé des deux côtés                                           | le premier arrivé en ligne gagne, l'autre est prévenu |
| S2  | La tablette modifie-t-elle en ligne ?                                        | oui, ses enfants seulement                            |
| S3  | Listes par enfant ou communes à la famille                                   | par enfant d'abord, communes plus tard                |
| S4  | Une table `reglages` à la place des quatre prévues                           | oui                                                   |
| S5  | Nombre de récompenses                                                        | 30 au plus                                            |
| S6  | Avant le Ramadan                                                             | lots 1 à 3 seulement                                  |
| S7  | Bonus, récitation, habitudes d'un jour passé (des actions, pas des réglages) | après les lots 1 à 3                                  |

## 12. Non vérifié

- Les lots 2 et 3 sont essayés sur une base **locale** (`supabase/outils/essai-envoi.mjs`), pas en ligne, ni avec deux
  vrais appareils.
- Une ligne supprimée reste en base (`actif` faux), pour que la tablette l'apprenne. Rien ne les efface encore au bout
  d'un certain temps.
- La durée des lots n'est pas estimée.
  - Le poids mesuré avec les lots 1 à 3 est de 321 Ko sur 340.
