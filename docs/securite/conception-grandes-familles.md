# Conception : famille, grande famille, et une seule base

> **Document historique (2026-12-31).** Firebase est abandonné : défis et malus passent par Supabase depuis les
> migrations 11 et 12 ([ADR 0005](../adr/0005-une-seule-base.md)). Les migrations 11 et 12, dites « pas encore
> installées » plus bas, sont en production d'après les notes du projet, à contrôler. Une famille peut avoir plusieurs
> groupes depuis la migration 15. Le passage depuis Firebase (section 4) n'a plus lieu d'être.

Depuis le 2026-12-28, l'application dit « groupe » (مجموعة) au lieu de « grande famille ». Suite prévue :
[conception-plusieurs-groupes.md](conception-plusieurs-groupes.md).

**Décisions du propriétaire, 2026-12-26** : distinguer la famille de la grande famille ; quitter Firebase pour une seule
base ; un parent crée un code et le partage ; rien n'est visible avant l'accord de la personne qui a créé le code.
**Codé sur la branche `feature/une-seule-base`** (PR 1, 2, 4, 5 et 7 du tableau 6), pas encore installé ni publié. Écarts avec
la proposition : un enfant se retire de tous les défis communs (« Ne plus partager »), pas défi par défi ; l'adresse du
demandeur n'est vérifiée que si l'inscription par e-mail l'exige. Les comptes et les e-mails sont dans
[conception-invitations.md](conception-invitations.md).

## 1. Les deux niveaux

|                   | **Famille**                                     | **Grande famille**                                          |
| ----------------- | ----------------------------------------------- | ----------------------------------------------------------- |
| Qui               | un ou plusieurs parents et **leurs** enfants    | plusieurs familles : cousins, cousines, oncles, tantes      |
| À quoi elle sert  | programme, récompenses, malus, suivi à distance | défis et classement en commun                               |
| Ce qu'on y voit   | tout, pour ses propres enfants                  | prénom ou surnom, thème, journées réussies, défis           |
| Ce qu'on n'y voit | les enfants des autres familles                 | sourates, étoiles, pièces, récompenses, **malus**, réglages |
| Coefficient malus | un par famille                                  | aucun                                                       |
| Dans la base      | table `familles`, qui existe déjà               | nouvelle table `grandes_familles`                           |

Exemple : Parent A et Parent B, avec Enfant 1 et Enfant 2, forment une famille. Parent C et Enfant 3 en forment une autre.
Les deux familles forment une grande famille : Enfant 1 et Enfant 3 peuvent faire un défi, mais Parent C ne voit pas le
programme d'Enfant 1.

Une famille appartient à **une** grande famille au plus pour commencer. Une famille peut aussi rester seule.

## 2. Le code de la grande famille

1. N'importe quel parent touche « Inviter dans la grande famille ». Un code de 16 caractères s'affiche.
2. Il **partage le même code** avec les autres parents. Le code vaut 7 jours et 10 demandes au plus.
3. Chaque parent le saisit. S'il n'a pas de compte, il en crée un, et sa propre famille avec.
4. Il choisit **lesquels de ses enfants** participent, et accepte ce qui sera partagé.
5. Il voit : « Demande envoyée. La personne qui a créé le code doit l'accepter. » En attendant, il se sert de sa propre
   famille normalement, mais **ne voit aucun enfant des autres**, et personne ne voit les siens.
6. La personne qui a créé le code voit l'adresse vérifiée du demandeur, et touche « Accepter » ou « Refuser ».

Seul le **créateur du code** peut accepter. S'il a quitté la grande famille, la demande tombe : un autre parent crée un
nouveau code. Un code égaré ne montre donc rien ; il ne permet que d'envoyer une demande.

**Sortir** : chaque famille quitte la grande famille quand elle veut, ou en retire un enfant. La famille qui a créé la
grande famille peut en retirer une autre. L'effet est immédiat ; les étoiles déjà gagnées restent.

## 3. Une seule base : ce qui remplace Firebase

| Aujourd'hui dans Firebase               | Demain dans Supabase                                               | Qui peut lire              | Qui peut écrire               |
| --------------------------------------- | ------------------------------------------------------------------ | -------------------------- | ----------------------------- |
| `enfants` : prénom, genre, thème, jours | `participants` : une ligne par enfant qui participe                | la grande famille          | la tablette de l'enfant       |
| `defis`                                 | `defis`, rattachés à une famille ou à une grande famille           | cette famille ou ce groupe | la famille qui a créé le défi |
| `malus` notés                           | `malus_notes`, rattachés à une famille                             | la famille seulement       | la famille seulement          |
| `coef`                                  | déjà fait : ligne `coef` de `reglages`, par famille (migration 10) | la famille                 | la famille                    |
| clé de famille partagée                 | plus de clé : un compte par parent, une liaison par tablette       |                            |                               |

Autres tables : `grandes_familles` (nom, famille créatrice) et `grande_famille_familles` (famille, état « en attente » ou
« acceptée », code utilisé, date). Une famille en attente n'ouvre **aucun** droit de lecture, dans un sens ni dans l'autre.

Sans compte, l'application continue de marcher sur une seule tablette, avec ses défis et ses malus. Il faut un compte
seulement pour relier plusieurs appareils.

### Une règle change : à confirmer

Aujourd'hui, toute tablette qui a la clé peut donner un malus à **tous** les enfants, et le coefficient est commun à tous.
Demain, **seuls les parents d'un enfant** lui donnent un malus, et chaque famille a son coefficient. Rien ne change à
l'intérieur d'une famille. Le calcul des étoiles, de la dette et des défis reste le même.

Un parent peut retirer son enfant d'un défi créé par une autre famille : un prix peut donner jusqu'à 100 étoiles.

## 4. Passer de Firebase à Supabase

**Le 2026-12-26, le propriétaire indique que la base Firebase est vide : aucun transfert en ligne n'est à faire.** Les défis
et les malus gardés sur une tablette y restent. Les étapes 4 et 5 ne servent que si une tablette avait encore des défis.

1. Sauvegarde en texte sur chaque tablette.
2. Chaque foyer a un compte et sa famille ; chaque tablette est reliée à **sa** famille.
3. Les foyers se retrouvent dans une grande famille, avec un code.
4. À la première liaison, la tablette envoie les malus de **ses** enfants et les défis en cours, avec leurs identifiants
   actuels : un envoi répété ne crée pas de doublon. Les prix déjà donnés sont dans la tablette et ne bougent pas.
5. La tablette vérifie que tout est arrivé, puis oublie la clé Firebase.
6. Quand toutes les tablettes sont passées, la base Firebase est fermée, puis effacée.

Pendant le passage, une tablette n'écrit jamais dans les deux bases. Un défi est transféré par une seule tablette.
**Retour en arrière** : tant que la base Firebase n'est pas effacée, la version précédente et la sauvegarde suffisent.

## 5. Tests indispensables

- Une famille en attente, refusée ou sortie ne lit rien, et n'est lue par personne.
- Une famille acceptée ne lit ni copie, ni réglage, ni malus d'une autre famille.
- Un parent qui n'a pas créé le code ne peut pas accepter la demande.
- Une famille ne modifie ni le défi, ni la participation, ni l'enfant d'une autre.
- Code expiré, annulé, ou onzième demande : refusés, avec le même message.
- Transfert répété : aucun doublon ; étoiles, dette et résultats de défis identiques avant et après.
- Tous les nouveaux écrans en français et en arabe, à 390 px.

## 6. Petites PR

| N°  | Contenu                                                                |
| --- | ---------------------------------------------------------------------- |
| 1   | Migration 11 : grandes familles, codes, demandes, droits, tests pgTAP  |
| 2   | Migration 12 : participants, défis, malus notés, tests pgTAP           |
| 3   | Fonction `accepter-invitation`, e-mails, « Mot de passe oublié ? »     |
| 4   | Échange des défis et des malus par Supabase, transfert depuis Firebase |
| 5   | Écrans : code, demande, accepter, enfants participants, quitter        |
| 6   | Politique, nouvel accord, supprimer mon compte                         |
| 7   | Retrait du code Firebase, après le passage de toutes les tablettes     |
