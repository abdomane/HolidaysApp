# Savoir qu'une tablette a un problème : les rapports techniques

**Statut : codé le 2027-01-01, installé nulle part.** Étapes : [MISE-EN-PRODUCTION.md](../MISE-EN-PRODUCTION.md),
« Migration 17 ».

**Décisions du propriétaire (2027-01-01)** : envoi par défaut, sauf refus du parent dans les réglages ; aucune question au
premier lancement ; contenu limité à la date, la version, l'écran, le type d'erreur et l'endroit du code ; 30 jours.

## 1. Ce qui part

Un exemple exact. C'est tout ce que la tablette envoie :

```json
{"p_version": "72d3508", "p_ecran": "jardin", "p_type": "TypeError", "p_endroit": "412:3018"}
```

| Champ   | Valeurs possibles                                                                                                     |
| ------- | --------------------------------------------------------------------------------------------------------------------- |
| version | 7 caractères, le commit publié                                                                                        |
| écran   | 9 mots fixes : `demarrage`, `missions`, `habitudes`, `sourate`, `jardin`, `resultats`, `defis`, `parent`, `telephone` |
| type    | 20 types connus du navigateur, sinon `autre`                                                                          |
| endroit | ligne et colonne dans notre fichier, sinon `inconnu`                                                                  |

La **date** est posée par la base, à la réception : une horloge fausse ne trompe pas, et la tablette n'envoie rien de plus.

**Jamais** : le message de l'erreur (il cite parfois les données : un prénom, une sourate), l'adresse de la page (elle
peut porter un code ou un jeton), la pile entière, le modèle d'appareil, la langue, un numéro d'appareil, de famille ou de
session. La règle est une **liste blanche**, tenue deux fois : sur la tablette (`src/core/erreurs.js`), puis dans la base,
dont aucune colonne n'accepte un texte libre.

Le mot `sourate` est le nom de l'écran « Ma sourate », le même pour tous : jamais quelle sourate.

**L'adresse IP.** Notre table ne la contient pas. Les journaux techniques de Supabase la voient, comme pour toute demande
(décors, suivi) : voir le [dossier RGPD](rgpd-dossier.md).

## 2. Ce qui est vu, et ce qui ne l'est pas

`src/sync/supabase/signaler.js` est le premier module chargé : une erreur pendant le démarrage est vue. Il écoute les
erreurs et les promesses refusées que personne n'a prévues, dans notre fichier seulement.

| Pas signalé                                         | Pourquoi                                               |
| --------------------------------------------------- | ------------------------------------------------------ |
| une image absente                                   | prévu : un émoji la remplace                           |
| ce que `safely` et `safelyAsync` rattrapent         | prévu : stockage plein, pas de réseau, texte illisible |
| une extension du navigateur, un autre script        | pas à nous                                             |
| le script de l'application ne se charge pas du tout | rien ne tourne pour le dire                            |
| le service worker, la page `admin/`                 | hors de la demande                                     |
| un écran faux, mais sans erreur                     | rien à attraper : seul un parent le voit               |

## 3. Sur la tablette

- Clé `zahrati.erreurs` : au plus 10 erreurs par jour, chacune une seule fois. Une erreur en boucle fait un rapport.
- Hors connexion, les rapports attendent le retour du réseau ou l'ouverture suivante. Aucun minuteur.
- Si la base refuse (fonction absente, par exemple) : la file est vidée, et plus aucun essai avant le lendemain.
- « Tout effacer » efface cette file. Elle n'est pas dans la sauvegarde exportée.
- Rien en local, rien depuis l'ancienne adresse GitHub Pages. La version d'essai ne joint que la base de test.
- Le module n'affiche rien et ne lève jamais d'erreur : un signalement qui échoue se tait.

## 4. Le refus du parent

Case « Envoyer un rapport quand l'application a un problème », dans « Réglages et sauvegarde » sur la tablette, et dans
« Tablettes et compte » sur le téléphone (aussi sous la connexion et sous l'accord, donc sans compte).

Le refus est la clé `zahrati.rapports` = `non`, **sur cet appareil, hors des données de l'application** :

- une sauvegarde restaurée ne peut donc pas réactiver l'envoi ;
- « Tout effacer » garde le refus. Il ne dit rien de l'enfant, et l'oublier réactiverait l'envoi en silence ;
- il vaut pour un appareil : le refus sur la tablette ne change pas le téléphone, et l'inverse ;
- effacer les données du navigateur l'efface aussi : l'envoi reprend, et la ligne d'information s'affiche de nouveau ;
- si le stockage est illisible, rien ne part.

**Être informé.** Une ligne, sans bouton, tant que l'envoi est permis :

- « Mes enfants » : en bas de la fiche du premier lancement, sous le code parent, juste au-dessus du bouton qui la
  termine. Ajouter un enfant plus tard passe par une autre fenêtre, sans la ligne ;
- « Moi, le parent » : la page de connexion montre la carte « Rapports techniques », avec la case pour refuser. La ligne
  est ensuite sur l'accueil du téléphone ;
- toujours sur l'accueil de l'espace parent. Les tablettes déjà installées l'ont donc aussi.

Elle n'est ni sur la première page (« Cet appareil est pour… », décision du propriétaire du 2027-01-01), ni sur un écran
de l'enfant.

Limite : une erreur sur la première page, ou avant que le parent arrive en bas de la fiche, peut partir avant que la
ligne soit lue. Rien ne part alors de plus que les quatre champs habituels.

## 5. Dans la base (migration 17)

- Des **compteurs** : une ligne par jour, version, écran, type et endroit, avec un nombre. Pas une ligne par appareil.
- `signaler_erreur` est ouverte à tous, avec la clé publique : elle revérifie tout, et répond toujours vide.
- Plafond : **2000 rapports par jour** pour toute la base. Au-delà, plus rien ne s'écrit ce jour-là. Quelqu'un de
  malveillant peut donc fausser les nombres ou remplir la journée, mais ni écrire un texte, ni lire, ni faire grossir la
  base au-delà de 60 000 lignes environ.
- Effacement à 30 jours par une tâche à part, `menage-erreurs`, à 3 h 37 (heure universelle). Elle marche même si
  l'effacement automatique (migration 16) est en `blanc` ou `arret`. Un export chiffré de la base, gardé 14 jours au plus,
  peut contenir des rapports un peu plus vieux.

## 6. Lire et être alerté

- **Page `admin/`, « Erreurs techniques »** : les mêmes erreurs réunies, les plus fréquentes d'abord, en lecture seule.
- **Veilleur** : une tâche GitHub à part de celle de l'effacement, avec son propre nom dans l'e-mail. Un e-mail le
  lendemain du premier jour où une erreur apparaît dans une version, puis plus rien pour elle. Limites : une nouvelle
  version qui garde l'erreur prévient une fois de plus ; si GitHub saute ce passage, seul l'écran montre l'erreur ;
  n'importe qui peut provoquer une fausse alerte, une par jour au plus.
- **Retrouver la ligne dans nos sources** : `node scripts/trouver-erreur.mjs 72d3508 412:3018`. Le script reconstruit cette
  version sur ton poste avec sa carte des sources. Aucune carte n'est publiée, et rien ne s'ajoute à la publication.

## 7. Accord des parents, et droit

**Changer `VERSION_ACCORD` ?** Pas fait, à décider. Ce que cela ferait : chaque parent déjà connecté reverrait la page de
l'accord, et **ne verrait plus ses enfants sur son téléphone** tant qu'il n'a pas touché « J'accepte ». Les tablettes,
elles, continueraient d'envoyer : la base regarde la date de l'accord et un retrait éventuel, pas la version du texte.
« Je refuse » arrêterait le suivi et lancerait l'effacement en ligne.

Conseil : **ne pas le changer**. L'accord porte sur les données des enfants ; un rapport n'en contient aucune. Un doute
reste : la politique promet un nouvel accord « si le sens de ce texte change ». Une partie ajoutée sur un autre sujet n'en
change pas le sens, à notre avis. La décision est au propriétaire.

> **NON VÉRIFIÉ : a-t-on le droit d'envoyer par défaut, sans accord, depuis l'appareil d'un enfant ?** Aucun juriste n'a
> répondu. À regarder : la règle sur la lecture et l'écriture dans l'appareil (article 82 de la loi Informatique et
> Libertés), l'intérêt légitime avec des enfants, et les règles des magasins d'applications. **À régler avant l'ouverture
> au grand public.** Si la réponse est non, il faudra une question Oui/Non, « Non » par défaut.
