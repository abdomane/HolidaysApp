# Inviter une famille depuis la page de l'administrateur

Écrite le 2027-01-02. **Codée et essayée sur une base locale seulement** : rien n'est installé en ligne, aucun vrai e-mail
n'est parti. Gestes d'installation : [MISE-EN-PRODUCTION.md](../MISE-EN-PRODUCTION.md), « Migration 19 » et « Le lien direct
des e-mails ». Suite de [conception-invitations.md](conception-invitations.md) ; remplace son code « nouvelle famille ».

## Ce que ça fait

1. L'administrateur tape l'adresse du parent sur la page `admin/`.
2. Le serveur crée le compte et une famille vide, puis envoie un lien. **Aucun code dans l'e-mail.**
3. Le parent touche « Continuer », choisit son mot de passe, donne son accord, ajoute ses enfants et crée le code de sa
   tablette.

La page montre seulement les invitations en attente : adresse, date, « Renvoyer », « Annuler ». Jamais les familles entrées.

Refusé par la base, quelle que soit la page : ajouter quelqu'un à une famille existante, rattacher un compte qui existe déjà,
ajouter un enfant. Aucune de ces actions n'a de fonction ici.

## Qui contrôle quoi

| Élément                                        | Rôle                                                                  | Qui peut l'appeler                     |
| ---------------------------------------------- | --------------------------------------------------------------------- | -------------------------------------- |
| fonction du serveur `inviter-famille`          | demande l'accord de la base, crée le compte, envoie                   | une session ; la base vérifie le reste |
| `familles_invitees()`                          | les invitations en attente, les places, les envois restants           | administrateur avec un code vérifié    |
| `preparer_famille_invitee(adresse)`            | droit, adresse, limites ; réserve la place                            | idem                                   |
| `preparer_renvoi_famille(numéro)`              | idem, et rend l'adresse à laquelle renvoyer                           | idem                                   |
| `annuler_famille_invitee(numéro)`              | efface l'invitation, le compte jamais ouvert et sa famille vide       | idem                                   |
| `rattacher_invite`, `compte_de_l_adresse` (13) | rattache le compte neuf ; dit s'il est sans risque de le supprimer    | le serveur seul                        |
| `invitation_permise` (13), remplacée           | un code « nouvelle famille » demande maintenant aussi un code vérifié | interne                                |

« Code vérifié » : `private.administrateur_confirme()` de la migration 18 (compte administrateur **et** session `aal2`).

La fonction du serveur appelle la base **avec la session de l'administrateur**. C'est donc la base qui juge, pas la page ni
la fonction. La clé secrète ne sert qu'après son accord.

## Limites

| Limite                                | Valeur          | Pourquoi                                                     |
| ------------------------------------- | --------------- | ------------------------------------------------------------ |
| familles                              | 10              | inchangée ; une invitation en attente occupe une place       |
| envois, toutes adresses               | 10 en 24 heures | une session volée n'arrose pas ; annuler ne remet pas à zéro |
| envois à une même invitation          | 5               | une adresse fausse ne reçoit pas de messages sans fin        |
| temps entre deux envois à la personne | 5 minutes       | double appui, impatience                                     |
| envois en même temps                  | 1               | un double appui n'envoie qu'un message                       |

`private.envois_famille` compte les envois : une date, sans adresse, effacée après 24 heures.

## Risques

| Risque                                            | Réponse                                                                            |
| ------------------------------------------------- | ---------------------------------------------------------------------------------- |
| mot de passe de l'administrateur volé             | rien sans l'appareil qui donne le code                                             |
| adresse mal tapée                                 | la famille est vide ; « Annuler » ; l'e-mail ne nomme personne                     |
| « Annuler » au moment où le parent ouvre son lien | le compte est verrouillé et relu : s'il est confirmé, la base refuse               |
| envoi raté                                        | le compte neuf est supprimé, seulement s'il n'a jamais servi ; la place est rendue |
| réponse perdue                                    | la page dit que le message est peut-être parti et relit la liste                   |
| la page révèle qu'une adresse a un compte         | accepté : seul l'administrateur vérifié le voit                                    |
| le lien ouvert par la messagerie                  | rien n'est utilisé avant « Continuer »                                             |
| le lien dans l'historique ou un rapport technique | il est après le `#` et retiré aussitôt ; un rapport n'envoie jamais l'adresse      |
| adresse gardée alors que personne ne répond       | la migration 16, **active**, efface le compte 7 jours après le dernier envoi       |

Deux cas à connaître :

- Le parent a touché « Continuer », puis fermé la page avant de choisir son mot de passe. Son adresse est confirmée : il
  quitte la liste d'attente et ne peut plus être réinvité. Il passe par « Mot de passe oublié ».
- Un compte sans famille existe déjà : il est refusé (« a déjà un compte »). Le rattacher reste un geste à la main,
  `supabase/outils/rattacher-parent.sql`.

## Durée du lien

Un seul réglage de Supabase, « Email OTP Expiration », fixe la durée de **tous** les liens : invitation, mot de passe
oublié, changement d'adresse. Il vaut 1 heure au départ ; la documentation déconseille plus de 24 heures.

Le mettre à 24 heures (`86400`) laisse donc aussi un lien « Mot de passe oublié » valable 24 heures au lieu d'une. Une
personne qui accède à la boîte du parent pendant ce temps peut changer son mot de passe. Le lien reste à usage unique, et un
nouveau lien remplace l'ancien.

Sans ce réglage, l'invitation marche quand même : après une heure, « Recevoir un nouveau lien » en envoie un autre au parent.

## Ordre d'installation

| Situation entre deux versions            | Ce qui se passe                                                          |
| ---------------------------------------- | ------------------------------------------------------------------------ |
| nouvelle page, base sans la migration 19 | la page dit « pas encore installée » ; rien d'autre ne change            |
| migration 19, ancienne application       | le téléphone cache de lui-même « Inviter une nouvelle famille »          |
| code « nouvelle famille » déjà donné     | il marche jusqu'à sa fin                                                 |
| nouvelle application, anciens modèles    | les anciens liens marchent                                               |
| nouveaux modèles, ancienne application   | **le lien ne fait rien** : publier l'application d'abord, coller ensuite |

Donc : migration 18, migration 19, fonction, application, et les modèles en dernier. La migration 19 a besoin de la 18, qui a
besoin des 16 et 17. L'effacement de la 16 doit être **actif** avant la première vraie invitation.

Le numéro 19 était prévu pour la suite de « nouvelle tablette » ([conception](../conception-nouvelle-tablette.md)) : elle prend
le 20.

## Revenir en arrière

« SQL Editor » : `revoke execute on function public.preparer_famille_invitee(text), public.preparer_renvoi_famille(uuid) from
authenticated;`. Plus rien ne part ; la liste et « Annuler » restent. Les familles déjà invitées ne perdent rien.

## Vérifié, et pas encore

Sur une base locale, avec le vrai service d'authentification (v2.199.0) et des adresses inventées : invitation, double appui,
renvoi (l'ancien lien meurt), lien utilisé deux fois, lien de 23 et de 25 heures avec le réglage à 24 heures, mot de passe,
accord, code de tablette, annulation. Tests : `inviter-famille.test.sql`, et les deux `inviter-famille.spec.js`.

Pas vérifié : un vrai e-mail, l'arrivée chez Hotmail, et tout ce qui est en ligne.
