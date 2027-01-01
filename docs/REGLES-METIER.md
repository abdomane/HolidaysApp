# Règles métier (comportement actuel)

Ces règles sont figées par `tests/caracterisation/`. Ne les change pas sans accord explicite.

> **À relire par le propriétaire (2026-12-31).** Trois points de cette page sont plus anciens que la partie « Règles
> métier » de [CLAUDE.md](../CLAUDE.md), qui fait foi : la récitation en cours (10 étoiles, puis 2 par jour suivant),
> une mission hors de la liste du jour (des pièces d'or, pas une étoile), et l'excédent de malus (une dette). Le
> tableau « À trancher » est donc tranché. Les badges cumulés, les pièces d'or et le coefficient des malus n'y sont
> pas décrits.

## Étoiles

- **Gagnées** : +1 par mission faite, +2 par journée complète, +10 par récitation (en cours et anciennes),
  plus le bonus parental et les prix de défis.
- **Disponibles** : `max(0, gagnées − dépensées − réservées − malus)`. L'excédent de malus est perdu.
- **Malus** : `v`, ou `floor(v/2)` s'il est marqué « rattrapé ». Il ne touche pas aux points de compétition.

## Journées

- Une journée est complète si toutes les missions demandées ce jour-là sont faites (au moins une demandée).
- Un jour de repos ne demande rien et n'interrompt pas la série.
- Chaque journée garde sa liste de tâches et son **objectif d'histoires** : les changer ne vaut que pour aujourd'hui
  et les jours à venir.
- **Le passé est acquis** (décision du 2026-12-26) : à minuit, une journée garde ses étoiles, ses pièces et sa fleur.
  Aucun réglage ni aucune saisie tardive ne les change, à la hausse comme à la baisse. Une mission oubliée se note
  encore, sans rien rapporter. La récitation garde de même ses jours suivants, et ne s'annule que le jour où elle est
  validée. Les journées d'avant cette règle ont gardé leur total du jour de la mise à jour.
- **« J'ai récité »** (décision du 2026-12-31) : l'enfant déclare sa récitation, le parent la confirme sur la tablette
  ou répond « Pas encore ». La date retenue est le jour de la déclaration. Confirmée plus tard, elle rapporte
  exactement ce qu'elle aurait rapporté ce jour-là : 10 étoiles, 2 par jour suivant, et les fleurs que seule la réponse
  du parent retardait. Exemple, deux jours à 4 autres missions : 24 étoiles, que le parent réponde le samedi ou le
  lundi. C'est la seule exception au passé acquis ; elle ne rattrape ni une mission oubliée, ni un réglage. « Pas
  encore » ne donne rien et l'enfant peut redemander, à une nouvelle date. Confirmée un autre jour que celui de la
  déclaration, une récitation ne s'annule plus. Un défi clôturé avant la confirmation garde son résultat.
- Ne sont pas figés : les missions faites et demandées comptées par un défi, les versets appris, les badges.
- **Aperçu « avant → après »** : une modification du plan qui ferait perdre des étoiles d'aujourd'hui, des journées
  complètes affichées ou un badge est montrée avant d'être enregistrée, sur la tablette comme sur le téléphone.

## Défis

- **Classement** : missions faites ÷ missions demandées, de `d1` à `min(d2, aujourd'hui)`.
  Départage : journées complètes, puis prénom.
- **Défi d'équipe** : réussi si le total de journées complètes atteint `o`. Chaque participant reçoit `b`.
- **Défi sur une mission** (`m`, une des cinq missions de base ; absent, toutes comptent). Mémorisation : versets appris.
  Révision : versets des sourates révisées, chaque jour compté. Lecture : histoires lues. Le plus grand nombre gagne.
  Écriture et anglais : jours faits ÷ jours demandés. Équipe : l'objectif `o` est dans la même unité.
- Un prix n'est attribué qu'une fois par défi et par enfant.

## Le départ d'un enfant

Décision du propriétaire, le 2027-01-01 : rien n'est choisi d'avance, le parent compose le programme de son enfant.

- **À la création**, après la fiche, l'étape « Son programme » propose les cinq missions, des idées et une tâche libre,
  sans rien de coché. Il en faut au moins une (10 au plus). La mémorisation demande sa sourate et ses versets, la
  révision au moins une sourate : sans ce choix, la création ne se termine pas. Rien n'est enregistré avant la fin.
- **Enfant suivant** : la même étape, avec les dates du plan de l'enfant affiché (ou les dates ordinaires si ce plan est
  terminé). « Reprendre le programme de … » copie d'un geste ses dates, ses missions, ses sourates, son rythme, ses types
  de journée et ses récompenses.
- **Plus tard**, ajouter la mémorisation ou la révision à un plan demande la sourate si le parent n'en a jamais choisi,
  sur la tablette comme sur le téléphone. Annuler ne change rien. C'est vrai aussi à la création d'un plan ; créé pour
  plusieurs enfants, il est refusé, avec le prénom, si un frère ou une sœur n'a pas encore sa sourate.
- Un nouveau plan d'un enfant déjà créé part toujours de ses activités actuelles. Les habitudes, les récompenses, les
  bonnes actions et les malus gardent leurs exemples de départ.

## Badges et limites

- 13 badges au plus, filtrés selon les tâches actives.
- 8 enfants, programme de 62 jours, 10 tâches, 60 versets, 8 participants par défi, malus de 1 à 50.
- Identifiants : `/^[A-Za-z0-9]{4,40}$/`.
- Un malus se donne aux enfants de sa famille ; un défi créé par une autre famille se lit sans se modifier.
- Groupes de familles : 5 au plus par famille, 10 familles par groupe ; un code vaut 7 jours et 10 demandes, 3 codes en
  cours au plus par groupe. Le parent choisit ses enfants groupe par groupe ; aucun ne l'est d'avance.
- Un défi est pour la famille, ou pour un seul groupe. Il se crée, se clôture et se supprime sur le téléphone du parent ;
  une tablette sans compte le fait dans son espace parent. Un groupe ne voit ni les autres groupes ni leurs défis.

## À trancher (figé tel quel en attendant)

| Comportement constaté                                                   | Question          |
| ----------------------------------------------------------------------- | ----------------- |
| Une mission faite hors de la liste du jour rapporte 1 étoile            | Voulu ?           |
| Une récitation prévue sur 2 jours rapporte 12 étoiles (10 + 2 missions) | Voulu, ou 10 ?    |
| L'excédent de malus est perdu                                           | Perdu, ou dette ? |
