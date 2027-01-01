# Conception : plusieurs groupes par famille

**État au 2026-12-28 : maquette et règles validées par le propriétaire, codées et publiées le même jour (PR 92).** Le
mot « groupe » (مجموعة) remplace « grande famille » dans l'application ; les tables gardent leur nom. Ce document complète
[conception-grandes-familles.md](conception-grandes-familles.md), dont les autres règles restent valables : code partagé,
accord du créateur du code, rien de visible avant cet accord.

## 1. Règles

| Sujet             | Règle                                                                                             |
| ----------------- | ------------------------------------------------------------------------------------------------- |
| Nombre            | 5 groupes au plus par famille, demandes en attente comprises ; 10 familles par groupe             |
| Nom du groupe     | choisi par la famille qui le crée, 40 caractères ; elle seule le change                           |
| Nom de la famille | un nom par groupe, comme aujourd'hui                                                              |
| Enfants           | choisis groupe par groupe ; aucun n'est partagé sans un choix                                     |
| Défi              | « ma famille seulement » ou **un seul** groupe ; les participants viennent de ce groupe           |
| Cloison           | un groupe ne voit ni les familles, ni les enfants, ni les défis, ni l'existence d'un autre groupe |
| Quitter           | arrête le partage dans ce groupe seulement ; retirer l'accord fait quitter tous les groupes       |

**Où se crée un défi** (décision du 2026-12-28) : dans le mode parent, sur le téléphone, où l'on choisit avec qui, ce qui
compte (toutes les missions ou une seule), les dates et les enfants. La tablette de l'enfant montre les défis. Une
tablette sans compte, seule, garde la création dans son espace parent : elle n'a pas de téléphone qui la suit.

Un enfant peut être dans deux groupes : chacun voit son prénom et ses missions par jour, comme aujourd'hui.

## 2. La base (migration 15)

- `grandes_familles` : colonne `nom`.
- `grande_famille_membres` : la clé devient (`famille_id`, `grande_famille_id`).
- `partages` (nouvelle) : `famille_id`, `enfant_gid`, `grande_famille_id`. Elle remplace `participants.partage` ; les
  partages actuels y sont recopiés.
- `defis` : colonne `grande_famille_id`, vide pour un défi de la famille. Un défi qui a déjà des enfants de plusieurs
  familles prend le groupe actuel. La base refuse un groupe dont la famille n'est pas membre, et un participant qui
  n'est ni de la famille ni partagé dans ce groupe. `creer_defi()`, `clore_defi()` et `supprimer_defi()` sont réservées
  aux parents ; `mes_defis()` leur rend les défis et les scores.
- Les fonctions reçoivent le groupe en paramètre. `mes_defis()` rend, pour chaque enfant, les groupes
  où il est partagé **avec cette famille**.
- Le détail par mission (`m`, par exemple le nombre de versets) n'est rendu à une autre famille que pour les missions
  d'un défi qu'elle voit. Sans ce filtre, un défi du groupe A montrerait les versets au groupe B.

## 3. Tests indispensables

- Famille A dans les groupes 1 et 2, B dans 1, C dans 2 : B et C ne se voient jamais, même par un enfant de A commun.
- Quitter le groupe 1 ne change rien dans le groupe 2.
- Un défi du groupe 1 n'arrive pas chez C, ni son détail par mission.
- Un défi envoyé avec un groupe dont la famille n'est pas membre est refusé.
- Sixième groupe, onzième famille : refusés.
- Migration : un groupe, ses partages et ses défis d'avant sont identiques après.
- Écrans en français et en arabe, à 390 px.

## 4. Ordre des PR

1. Migration 15 et tests pgTAP, installée sur le projet de test après accord.
2. Écrans du téléphone : liste des groupes, un groupe, code, demande.
3. Défis sur le téléphone : créer, clôturer, supprimer ; la tablette reliée ne fait plus que les montrer.

La base et l'application se publient ensemble : une ancienne version de l'application ne connaît pas les groupes.
