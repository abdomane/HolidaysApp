# Conception : le journal des étoiles (lot L5)

> **2026-12-31** : Firebase est abandonné (ADR 0005). Ce qui le cite ici, dont le dossier `sync/firebase/`, décrit
> l'état d'alors.

**Statut : validé par le propriétaire le 2026-12-26, avec deux changements.** Le reste du document décrit l'état d'avant
ces décisions (`dev` à `574c7d8`).

- **J2, l'inverse de la recommandation : le passé est acquis.** À minuit, chaque journée garde ses étoiles, ses pièces et
  sa fleur ; ni un réglage ni une saisie tardive ne les change (option C du § 3). J4 et J5 sont réglées par là.
- **J7 : le code commence tout de suite**, sur la version d'essai. La production n'est pas touchée.

Conséquence pour J1 : le journal reste **dérivé**. Il lit le gain enregistré dans chaque journée passée (`x.g`, voir
`src/core/acquis.js`) au lieu de le recalculer. Une ligne d'un jour passé ne disparaît donc plus. Cette PR passe avant
celles du § 8.

Précision du 2026-12-31 : la version d'avant garde `x.g` sans le lire (le § 4 dit qu'elle l'efface, ce n'est vrai que
de `rec.s`). Après un retour en arrière, la mise à jour suivante refait donc l'acquis à partir du total du moment.

## Ce qui est codé (2026-12-31)

`src/core/journal.js` : `journal(enfant, malus)` donne les lignes, `totaux(lignes, coefficient)` les additionne. Là où le
texte plus bas diffère, c'est ceci qui vaut :

- **Jours passés** : le journal lit `x.g` par `gainsDuPlan`, comme `stars()`. Le § 3 décrit l'ancien recalcul ; la
  recommandation A et la décision J2 ne s'appliquent plus.
- **Jours suivants d'une récitation** : on n'en garde que le nombre (`rec.s`), pas les dates. L'identifiant finit donc
  par leur rang, `s-<plan>-<at>-<sourate>-1`, et chaque ligne porte le jour de la validation. Le programme d'un plan en
  donne un au plus ; une donnée relue peut en porter jusqu'à 6.
- **Version des données** : 4 depuis le passé acquis (le § 5 dit 3). Le journal ne la change pas.
- **Source d'une ligne** : `{plan, tache}`, `{plan, sourate}`, `{defi}` ou `{h, jr}` ; vide pour le reste.
- **Contrôle des identifiants** (§ 2) : pas encore écrit. Il viendra avec ce qui recevra des lignes.
- **Poids** : rien n'importe encore le module, donc 0 Ko publié.
- **Preuve** : `tests/unit/journal.spec.js`. Le détail par source et les pièces sont comparés aussi.

## En bref

- **Le journal** est la liste des lignes qui expliquent le total d'un enfant : « +1, écriture, 20 décembre »,
  « −8, récompense obtenue ». Chaque ligne a un identifiant qui ne change pas.
- **Recommandation : un journal dérivé.** Il est recalculé à partir des données de la tablette quand on en a besoin, et
  jamais enregistré. Aucune donnée à reprendre, aucune étoile donnée deux fois, retour en arrière sans perte.
- **Pourquoi pas un journal enregistré** : tu as choisi que certains réglages recalculent le passé, avec un aperçu
  « avant → après ». Un journal figé contredirait ce choix à chaque changement de date ou de type de journée.
- **Faisable** : un prototype jetable, hors du dépôt, retrouve exactement `stars()` sur 3 009 jeux de données inventés.
- **Limite** : ce journal ne suffit ni au classement des défis, ni à plusieurs appareils (§ 6). Il en est une brique.
- **Au passage**, quatre comportements actuels à connaître (§ 3), dont une journée complète qui perd 2 étoiles à minuit.

## 1. D'où viennent les étoiles et les pièces aujourd'hui

`stars()` (`src/core/etoiles.js:40`) refait tout le calcul à chaque affichage. `src/regles/etoiles.js:7` y ajoute les
malus de la famille.

### Étoiles gagnées

| Source                         | Valeur                               | Calcul                                          | Donnée d'origine                                          | Trace datée ?                |
| ------------------------------ | ------------------------------------ | ----------------------------------------------- | --------------------------------------------------------- | ---------------------------- |
| Mission de la liste du jour    | +1                                   | `src/core/missions.js:28`                       | la journée, `k.d[date]`                                   | le jour                      |
| Journée complète               | +2                                   | `src/core/missions.js:34`, `core/etoiles.js:12` | la journée et les réglages du plan                        | le jour                      |
| Récitation, en cours ou rangée | +10                                  | `src/core/missions.js:38`                       | `k.rec`, `k.old`                                          | oui (`d`, `at`), sans numéro |
| Jours suivants de récitation   | +2 par jour                          | `src/core/missions.js:37`                       | `k.rec` et la fin du plan                                 | déduite des dates du plan    |
| Bonus du parent                | +1 ou −1 par appui, total de 0 à 999 | `src/core/etoiles.js:43`                        | `k.bonus`, écrit par `src/ui/actions.js:753`              | **non : un simple total**    |
| Prix de défi                   | 0 à 100                              | `src/core/etoiles.js:43`                        | `k.prix`, écrit par `sync/firebase/synchronisation.js:39` | oui, numéro du défi          |
| Pièces converties              | partie entière de (pièces ÷ 4)       | `src/core/pieces.js:29`                         | `k.ba.conv`, écrit par `src/core/pieces.js:86`            | oui                          |

Les missions, journées et récitations sont comptées dans **tous les plans** de l'enfant (`vues`, `src/core/plans.js:9`).

### Pièces d'or

| Source ou usage                | Valeur                       | Où                                                         |
| ------------------------------ | ---------------------------- | ---------------------------------------------------------- |
| Bonne action validée ou donnée | +1 à +20                     | `k.ba.got`, `src/core/pieces.js:51` et `:68`               |
| Habitude validée               | +0 à +20                     | `k.ba.got` avec `h` et `jr`, `src/core/pieces.js:65`       |
| Mission faite hors de la liste | +0 à +10, 1 par défaut       | **calculée**, `src/core/pieces.js:13`, `missions.js:12`    |
| Conversion accordée            | − multiple de 4              | `k.ba.conv`, plafonnée aux pièces gagnées (`pieces.js:23`) |
| Conversion demandée            | réservée, pas encore retirée | `k.ba.creq`, `src/core/pieces.js:24`                       |

### Étoiles retirées

| Dépense                | Valeur                                                | Où                                            |
| ---------------------- | ----------------------------------------------------- | --------------------------------------------- |
| Récompense obtenue     | − prix au moment de la demande                        | `k.rw.got`, `src/core/recompenses.js:11`      |
| Récompense demandée    | réservée                                              | `k.rw.req`, `src/ui/actions.js:762`           |
| Malus                  | `v`, ou `floor(v ÷ 2)` s'il est racheté               | `store.fam.malus[gid]`, `src/core/malus.js:4` |
| Total retiré par malus | `floor(somme × coefficient)`, coefficient 0, 0,5 ou 1 | `src/core/malus.js:14`, `store.mco`           |

Disponibles et dette sont calculées à la fin, sur les totaux (`src/core/etoiles.js:52-53`).

### Qui se sert de ces totaux

L'écran du jour, le trésor, le bilan, l'espace parent, le téléphone (`src/core/suivi-parent.js:35`) et l'aperçu d'un
plan (`src/core/apercu-plan.js:12`). Le trésor a déjà un détail par source (`detailEtoiles`, `src/core/etoiles.js:15`),
mais en sommes, sans dates ni identifiants. Le journal est ce détail, une ligne à la fois.

Les badges, le niveau et la série ne rapportent rien : ils n'entrent pas dans le journal.

## 2. Le format d'une ligne

L'audit proposait `{id, enfant, type, valeur, date, source}`. Il faut un champ de plus, **`monnaie`** : depuis les pièces
d'or, une même mission rapporte une étoile ou des pièces selon la liste du jour.

```
{
  id: 'm-planAAAA-20261220-e',
  enfant: 'GIDTEST000k1',          // gid ; ajouté seulement quand la ligne quitte la tablette
  type: 'mission',
  monnaie: 'etoile',               // ou 'piece'
  valeur: 1,                       // négatif pour une dépense
  date: '2026-12-20',              // le jour concerné
  at: 0,                           // l'heure enregistrée, si elle existe
  source: {plan: 'planAAAA', tache: 'e'}
}
```

Une ligne ne contient ni texte libre, ni prénom, ni titre d'histoire. Elle reste une donnée personnelle d'enfant dès
qu'elle porte un `gid`.

### Les identifiants

Ils sont construits à partir de ce que la ligne décrit, jamais tirés au hasard ni numérotés dans l'ordre.

| Type                 | Identifiant                      | Stable parce que                                     |
| -------------------- | -------------------------------- | ---------------------------------------------------- |
| `mission`            | `m-<plan>-<jour>-<tâche>`        | une tâche ne compte qu'une fois par jour et par plan |
| `journee`            | `f-<plan>-<jour>`                | idem                                                 |
| `recitation`         | `r-<plan>-<at>-<sourate>`        | `at` est gardé quand la récitation est rangée        |
| `suite`              | `s-<plan>-<at>-<sourate>-<jour>` | un jour, une ligne                                   |
| `bonus`              | `b-reprise`, puis `b-<id>` (§ 5) | aujourd'hui, une seule ligne pour tout le total      |
| `prix`               | `d-<défi>`                       | l'identifiant du prix est déjà celui du défi         |
| `action`, `habitude` | `g-<id>`                         | l'identifiant de la demande est gardé                |
| `conversion`         | `c-<id>`                         | idem                                                 |
| `recompense`         | `w-<id>`                         | idem                                                 |
| `malus`              | `x-<id>`                         | idem                                                 |

Les demandes en attente ont leurs types à part (`conversion_demandee`, `recompense_demandee`) : elles réservent, elles ne
dépensent pas.

- L'identifiant est unique **pour un enfant**. La clé complète est `gid` + `id`.
- Une mission qui passe « hors de la liste » garde son identifiant ; seules `monnaie` et `valeur` changent.
- `okId` (`src/core/ids.js:14`) refuse le tiret : ces identifiants auront leur propre contrôle.
- **Doublons à prévoir** : deux récitations sans heure (`at` à 0), ou une ligne présente deux fois dans des données
  abîmées. `stars()` les compte toutes. Le journal ajoute donc `-2`, `-3`, dans l'ordre de lecture, pour rester égal.

### Idempotence

Relire les mêmes données donne la même liste. Le journal se **remplace**, il ne s'ajoute jamais à un autre : recevoir
deux fois la même ligne revient à l'écrire deux fois au même endroit.

### Ce qui ne se met pas dans une ligne

Quatre règles portent sur des **totaux**. Elles restent dans une petite fonction qui additionne le journal :

1. les étoiles converties : `floor(min(pièces converties, pièces gagnées) ÷ 4)` ;
2. les malus : `floor(somme × coefficient)`. À 0,5, deux malus de 1 retirent 1 étoile ; comptés un par un, ils en
   retireraient 0. La ligne garde donc la valeur sans coefficient ;
3. les étoiles disponibles, jamais sous 0 ;
4. la dette.

## 3. Ce qui se recalcule sur le passé

Essais faits avec les vraies règles de `src/core/`, sur des enfants inventés.

| Changement                                                        | Effet mesuré               | Dans le journal                                               |
| ----------------------------------------------------------------- | -------------------------- | ------------------------------------------------------------- |
| Fin du plan avancée du 3 janvier au 21 décembre                   | 35 → 32 étoiles            | une mission et une journée disparaissent                      |
| Un jour passé mis en « Repos »                                    | 35 → 33 étoiles            | la journée complète disparaît                                 |
| Pièces d'une tâche : 1 → 3                                        | 1 → 3 pièces               | la même ligne change de valeur                                |
| Pièces d'une tâche : 4 → 1, après une conversion                  | 4 → 1 pièces, 1 → 0 étoile | la ligne change ; le plafond annule la conversion             |
| Nouvelle sourate, récitation de 2 jours en cours                  | 36 → 30 étoiles            | la suite (+2) et deux journées complètes disparaissent        |
| Nouvelle sourate, versets notés un jour « Décalé »                | 3 → 1 étoiles              | la journée complète disparaît                                 |
| Nouvelle sourate, sans récitation ni jour décalé                  | 35 → 35                    | rien                                                          |
| Liste des sourates à réviser vidée                                | 4 → 6 étoiles              | une journée complète **apparaît**                             |
| Coefficient des malus, malus racheté ou supprimé                  | selon le malus             | lignes intactes si coefficient ; sinon modifiée ou ôtée       |
| Versets d'un ancien jour corrigés, 3 → 15, sourate finie plus tôt | 35 → 23 étoiles            | les missions et journées **des jours suivants** disparaissent |
| Récitation annulée par le parent                                  | 19 → 7 étoiles             | la récitation et sa suite disparaissent                       |

Ne recalculent **pas** le passé : la liste des tâches et l'objectif d'histoires, gardés dans chaque journée
(`src/core/memorisation.js:72` et `:94`), et les prix des catalogues, copiés dans la demande.

### Quatre comportements à connaître

Constatés, pas corrigés. Les deux premiers peuvent surprendre un enfant.

1. **Une journée complète peut perdre 2 étoiles à minuit.** Jour « Centre » avec 0 verset par jour au centre : le jour
   même, la mémorisation n'est pas demandée ; le lendemain, elle l'est (`src/core/memorisation.js:42-61`). Mesuré :
   6 → 4 étoiles sans que personne ne touche à rien. Un jour ordinaire ne bouge pas (7 → 7).
2. **Corriger les versets d'un ancien jour agit sur les jours suivants** (35 → 23 ci-dessus). Une fois la sourate finie,
   les jours suivants deviennent des jours de révision, et leurs versets notés ne comptent plus. L'aperçu
   « avant → après » couvre les réglages du plan, pas la saisie d'une journée.
3. **Les listes longues sont coupées à la lecture** : 3 000 bonnes actions et habitudes, 500 conversions
   (`src/state/schema.js:141-143`). Au-delà, les plus anciennes sortent du total : des pièces ou des étoiles se perdent.
   Avec 8 habitudes par jour, la première limite arrive après un an environ.
4. **Une même journée peut compter différemment dans les étoiles et dans un défi** : un jour sorti des dates d'un plan
   non affiché rapporte ses étoiles, mais `daysOf` (`src/core/defis.js:17`) le juge avec le plan affiché.

### Là où un journal figé est incompatible

Un journal figé écrit une ligne une fois et ne la retouche plus. **Il est incompatible avec les règles actuelles** pour :
les dates, le type de journée, les pièces par tâche, la sourate et la révision, et la correction d'une journée passée.
Le coefficient des malus et la dette ne posent pas de problème : ils s'appliquent au total.

| Option | Principe                                                    | Pour                                   | Contre                                                                 |
| ------ | ----------------------------------------------------------- | -------------------------------------- | ---------------------------------------------------------------------- |
| **A**  | **Le passé continue de se recalculer ; le journal suit**    | aucune règle changée, une seule vérité | une ligne peut disparaître : ce n'est pas un historique des opérations |
| B      | Figer un plan quand il se termine                           | les vieux plans ne bougent plus        | nouvelle règle ; corriger un oubli après la fin devient compliqué      |
| C      | Figer chaque journée à minuit                               | plus aucune surprise                   | nouvelle règle ; empêche de corriger pendant les vacances              |
| D      | Tout garder, avec une ligne de correction à chaque recalcul | historique complet                     | voir § 4 : gros, fragile, corrections en double sur deux appareils     |

**Recommandation : A.** C'est la suite de ton choix du 2026-12-24 pour les plans (recalcul avec aperçu, et non passé
figé : `docs/securite/conception-plans-telephone.md`, § 3). B et C resteraient possibles plus tard : un journal dérivé
n'empêche rien.

## 4. Journal dérivé ou enregistré

|                                           | Dérivé (recommandé)        | Enregistré                                                     |
| ----------------------------------------- | -------------------------- | -------------------------------------------------------------- |
| Où est la vérité                          | dans les données actuelles | à deux endroits, qui peuvent se contredire                     |
| Recalcul du passé                         | automatique                | une correction à écrire à chaque réglage, saisie et minuit     |
| Reprise des données                       | rien à faire               | une migration, avec risque de double compte                    |
| Retour à une version précédente           | rien à faire               | l'ancienne version efface le journal au premier enregistrement |
| « Quand cette étoile a-t-elle disparu ? » | non                        | oui                                                            |
| Place dans la tablette                    | 0                          | voir ci-dessous                                                |

L'effacement par une ancienne version est vérifié : `normStore` et `normKid` ne gardent que les champs qu'ils
connaissent (`src/state/schema.js:290` et `:483`).

### La place

Mesures sur des enfants inventés, tâches et habitudes toutes remplies. Tailles du texte JSON, en milliers de caractères
(1 024).

| Un enfant avec                                         | Lignes | Données actuelles | Journal complet | Journal raccourci |
| ------------------------------------------------------ | ------ | ----------------- | --------------- | ----------------- |
| 1 plan de 16 jours, 5 tâches, 64 habitudes             | 130    | 12                | 18              | 6                 |
| 4 plans de 30 jours, 6 tâches, 480 habitudes           | 1 095  | 92                | 153             | 52                |
| 12 plans de 60 jours, 10 tâches, 3 000 habitudes (max) | 9 438  | 705               | 1 383           | 468               |

Chrome accepte 5 177 344 caractères par adresse (mesuré), **copies de secours comprises**. Un journal enregistré
ferait plus que doubler les données. Pour 8 enfants au maximum, il dépasserait la limite à lui seul (environ
11 millions). À noter : dans ce cas extrême, les données actuelles la dépassent déjà (5,8 millions) ; aucune famille
n'en est proche.

### Le poids et la vitesse

- Prototype minifié : **1,3 Ko** compressé. Noyau actuel : 343,0 Ko pour un budget de 360 Ko.
- Tant qu'aucun écran ne l'utilise, le module n'entre pas dans l'application publiée : 0 Ko.
- Calcul sur ce PC, une seule mesure : 5 ms pour l'enfant à 4 plans, 65 ms au maximum. Une tablette est plus lente :
  **ne pas calculer le journal à chaque affichage**. `stars()` reste le calcul des écrans.

## 5. Reprise, sauvegarde, retour en arrière

**Reprise.** Rien à convertir : le journal d'une ancienne journée se déduit comme celui d'aujourd'hui. Le numéro de
version des données reste 3. Il n'y a aucun moment où des étoiles seraient « versées » d'un système à l'autre, donc
aucun risque de les verser deux fois.

**Sauvegarde.** Le texte exporté ne change pas (`src/state/sauvegarde.js:5`) et ne contient pas le journal : il se
recalcule après la restauration.

**Restauration.** Elle remplace les enfants de la tablette ; leur journal change avec eux. Trois points :

- les prix de défi ne sont pas redonnés, car reconnus par l'identifiant du défi (`synchronisation.js:37`) ;
- une réponse d'un parent n'est pas appliquée deux fois (`src/core/reponses.js:61-65`) ;
- une sauvegarde **d'avant les plans** (sans identifiant de plan) reçoit un identifiant au hasard à chaque lecture
  (`src/state/schema.js:179`, vérifié). Les totaux sont justes, mais les identifiants du journal diffèrent d'une
  restauration à l'autre. Sans effet en local. À retenir pour plus tard : **ne jamais fusionner** le journal d'une
  sauvegarde avec un autre, toujours remplacer.

**Retour en arrière.** Publier la version précédente suffit : aucune donnée n'a changé de forme.

### Le cas du bonus : la seule source sans trace

`k.bonus` est un total. On ne sait pas quand chaque étoile a été donnée, et deux appareils qui ajoutent chacun +1
perdraient une étoile. Proposition, dans une PR à part et seulement si tu la veux :

- garder `k.bonus` comme **seule vérité** du total, avec les mêmes boutons et les mêmes limites ;
- ajouter une petite liste `k.bo` : `{id, v: 1 ou −1, at}`, une ligne par changement réel ;
- la ligne `b-reprise` vaut `k.bonus − somme des lignes` : au départ, tout le total existant. Rien n'est ajouté ;
- la liste garde les 200 dernières lignes ; les plus anciennes rejoignent `b-reprise` toutes seules ;
- si l'ancienne version revient, elle efface `k.bo` et garde `k.bonus` : total intact, détail perdu.

C'est le seul morceau qui serait enregistré. Le nom du champ et la limite de 200 se décident avec le code.

## 6. Ce que cela permet ensuite

Sans concevoir ces lots.

**Défis hors de Firebase.** Le classement compare les missions faites aux missions **demandées**
(`src/core/defis.js:19`). Une mission demandée et non faite ne rapporte rien : elle n'est pas dans un journal d'étoiles.
Il faut donc garder, à côté, une ligne de score par jour (`[faites, demandées, complète]`), que `daysOf` produit déjà.
Le journal sert au défi d'équipe (journées complètes) et surtout aux **prix** : `d-<défi>` empêche de donner deux fois,
à condition que les défis **gardent leur identifiant** en quittant Firebase.

**Un enfant sur plusieurs appareils.** Ce qui doit voyager, ce sont les **faits** (journées, validations, conversions),
pas les étoiles : chaque appareil recalcule ensuite les mêmes totaux. Le journal aide à vérifier que deux appareils
arrivent au même résultat, et à montrer la ligne qui diffère. Restera à traiter dans ce lot :

- le bonus (ci-dessus) et les récitations, qui n'ont pas de numéro ;
- la même habitude cochée sur deux appareils : deux identifiants au hasard, donc deux fois les pièces. La bonne clé est
  l'habitude et le jour (`h` et `jr`), que la ligne garde dans `source` ;
- les demandes refusées ou annulées : elles sont effacées sans trace, une fusion les ferait revenir ;
- deux saisies différentes de la même journée.

**Supabase.** Rien à créer pour L5. La copie d'un enfant (`src/core/copie.js:34`) contient déjà tous les faits, malus et
coefficient compris : le téléphone peut dériver le même journal. Si un jour le serveur le reçoit, il remplacera les
lignes par `gid` + `id` et enlèvera celles qui ont disparu. Il ne calculera pas d'étoiles.

## 7. Prouver l'égalité avec le calcul actuel

**La règle** : pour tout enfant, additionner le journal redonne exactement les six valeurs de `stars()` (`earned`,
`spent`, `held`, `mal`, `avail`, `dette`), le détail de `detailEtoiles` et les pièces possédées. Deux lignes n'ont jamais
le même identifiant.

**Déjà vérifié avec le prototype** : les 3 jeux de `tests/fixtures/jeux.js` et 3 000 enfants tirés au hasard (graine
fixe), chacun aux trois coefficients. Aucun écart sur les six valeurs ni sur les pièces possédées, aucun identifiant en
double ; 205 cas avec le plafond des conversions, 202 avec une dette. Le détail par source est
identique lui aussi, sur 610 enfants.

**À écrire dans le dépôt** :

1. **Jeux existants** : `debutante`, `enCours`, `grandeFamille`. Ils ne suffisent pas : aucun n'a de second plan, de pièces
   validées ni de conversion.
2. **Jeu « complet »** inventé : plusieurs plans, pièces, habitudes, conversions, récompenses, malus.
3. **Jeux au hasard**, avec une graine fixe et l'horloge arrêtée, pour rejouer un échec.
4. **Cas limites**, un test chacun :
   - mission hors liste, à 0 pièce et à 10 pièces ; habitude à 0 pièce ;
   - récitation d'un, deux et trois jours ; annulée ; rangée par un changement de sourate ; deux sans heure ;
   - plafond des conversions ; malus de 1 au coefficient 0,5 ; malus racheté, supprimé ; dette ;
   - jour hors des dates du plan ; même date dans deux plans ; tâche libre retirée de la liste ;
   - bonus à 0 et à 999 ; ligne en double ; données abîmées ; sauvegarde d'avant les plans ;
   - passage de minuit, dont le jour « Centre » à 0 verset ; heure d'été et autre fuseau horaire.
5. **Stabilité** : mêmes données, même journal ; changer le plan affiché ne change aucun identifiant ; ajouter une
   journée ne modifie que les lignes attendues.
6. **Tests de caractérisation** inchangés : aucune valeur de `tests/caracterisation/attendus/` ne doit bouger.

## 8. Découpage en petites PR

Chacune se publie seule et se retire seule.

| PR  | Contenu                                                                                      | Visible ?        | Risque et parade                                                                                  |
| --- | -------------------------------------------------------------------------------------------- | ---------------- | ------------------------------------------------------------------------------------------------- |
| 1   | Tests seulement : jeu complet, jeux au hasard, cas limites du calcul **actuel**              | non              | figer un défaut comme une règle : les comportements du § 3 sont nommés dans les tests             |
| 2   | `src/core/journal.js` (dérivé) et sa fonction d'addition, avec les tests d'égalité           | non, 0 Ko publié | deux calculs qui s'écartent plus tard : l'égalité est testée en CI                                |
| 3   | `missionsDuPlan` compte les lignes du journal : la règle n'est plus écrite qu'une fois       | non              | toucher au cœur du calcul, et lenteur : tests de caractérisation et mesure sur une vraie tablette |
| 4   | Facultative : le détail du bonus (`k.bo`)                                                    | non              | seule PR qui ajoute une donnée : essai d'aller-retour avec la version précédente                  |
| 5   | Facultative : un écran « d'où viennent mes étoiles », jour par jour, en français et en arabe | oui              | une ligne qui disparaît après un réglage peut inquiéter : à concevoir à part                      |

**Ordre conseillé** : PR 1 et 2 après le Ramadan. PR 3 et 4 juste avant le lot qui en a besoin (défis ou plusieurs
appareils) : seules, elles n'apportent rien aux enfants. PR 5 seulement si tu en as envie.

Aucune de ces PR ne demande de migration Supabase.

## 9. Décisions à prendre

| N°  | Question                                                                                            | Recommandation                                                                                 |
| --- | --------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| J1  | Journal recalculé (dérivé) ou enregistré dans la tablette ?                                         | **dérivé** : rien à migrer, aucune étoile en double, aucune place prise                        |
| J2  | Un réglage peut-il continuer à changer les étoiles des jours passés ?                               | **oui**, comme aujourd'hui, avec l'aperçu « avant → après »                                    |
| J3  | Garder la date de chaque étoile bonus (PR 4) ?                                                      | **oui, mais plus tard**, juste avant le suivi sur plusieurs appareils                          |
| J4  | Une journée « Centre » à 0 verset, complète le soir, perd 2 étoiles à minuit : à corriger ?         | **oui**, dans un correctif à part : elle devrait rester complète. C'est un changement de règle |
| J5  | Corriger les versets d'un ancien jour peut retirer des étoiles aux jours suivants : à changer ?     | **garder la règle**, et montrer l'aperçu avant d'enregistrer la correction                     |
| J6  | Au-delà de 3 000 validations ou 500 conversions, les plus anciennes ne comptent plus : à corriger ? | **oui, sans urgence** : garder leur total avant de les couper, avant l'été 2027                |
| J7  | Quand coder ?                                                                                       | **PR 1 et 2 après le Ramadan**, le reste avec le lot qui en a besoin                           |
