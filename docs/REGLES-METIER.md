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
  et les jours à venir, un jour passé n'est plus recalculé, à la hausse comme à la baisse. Les journées
  enregistrées avant cette règle ont pris l'objectif en vigueur à la mise à jour, sans changer aucune étoile.
  Les dates, le type de journée et les pièces par tâche continuent de recalculer le passé.
- **Aperçu « avant → après »** : une modification du plan (dates, tâches, pièces par tâche, histoires par jour, sourate, planning, révision)
  qui ferait perdre des étoiles, des pièces, des journées complètes ou un badge est montrée avant d'être enregistrée,
  sur la tablette comme sur le téléphone. Les règles de calcul ne changent pas.

## Défis

- **Classement** : missions faites ÷ missions demandées, de `d1` à `min(d2, aujourd'hui)`.
  Départage : journées complètes, puis prénom.
- **Défi d'équipe** : réussi si le total de journées complètes atteint `o`. Chaque participant reçoit `b`.
- **Défi sur une mission** (`m`, une des cinq missions de base ; absent, toutes comptent). Mémorisation : versets appris.
  Révision : versets des sourates révisées, chaque jour compté. Lecture : histoires lues. Le plus grand nombre gagne.
  Écriture et anglais : jours faits ÷ jours demandés. Équipe : l'objectif `o` est dans la même unité.
- Un prix n'est attribué qu'une fois par défi et par enfant.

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
