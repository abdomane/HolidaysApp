# Faut-il une analyse d'impact (AIPD) ? Première évaluation

> **Mention du 2026-12-31**, sans toucher au texte : l'application n'utilise plus Firebase
> ([ADR 0005](../adr/0005-une-seule-base.md)). Le risque lié à la clé partagée décrit l'état d'alors.

**Écrite le 2026-12-26. Ce n'est pas un avis juridique.** L'analyse complète est dans
[aipd.md](aipd.md), qui fait foi pour les risques et les mesures.

**Réponse courte : oui, avant d'ouvrir la bêta.** Deux des neuf critères européens sont clairement remplis, et la CNIL
demande une analyse à partir de deux.

## Les neuf critères

Source : [CNIL, ce qu'il faut savoir sur l'AIPD](https://www.cnil.fr/fr/ce-quil-faut-savoir-sur-lanalyse-dimpact-relative-la-protection-des-donnees-aipd),
lue le 2026-12-26 (page de 2017).

| Critère                                | Rempli ?  | Pourquoi                                                                              |
| -------------------------------------- | --------- | ------------------------------------------------------------------------------------- |
| Données sensibles                      | **oui**   | sourates et Juz Amma : convictions religieuses possibles                              |
| Personnes vulnérables                  | **oui**   | des enfants d'école primaire                                                          |
| Évaluation ou notation                 | en partie | étoiles, malus, classement ; mais le parent fixe les règles, sans effet hors du foyer |
| Surveillance systématique              | en partie | un suivi quotidien de l'enfant par ses parents                                        |
| Usage innovant                         | non       | technologies courantes, ni intelligence artificielle, ni objet connecté               |
| Grande échelle                         | non       | 10 familles au plus pendant la bêta                                                   |
| Décision automatique à effet important | non       | étoiles et badges seulement                                                           |
| Croisement de données                  | non       | aucune source extérieure                                                              |
| Exclusion d'un droit ou d'un contrat   | non       | sans objet                                                                            |

La petite taille de la bêta réduit le risque, sans supprimer les deux premiers critères. Dans la
[liste des traitements dispensés](https://www.cnil.fr/fr/liste-traitements-aipd-non-requise), aucun cas lu ne ressemble à
celui-ci ; elle recommande d'ailleurs une analyse en cas de doute.

## Ce que l'analyse devra contenir

1. **Description** : la [conception Supabase](conception-supabase.md) et la note courte en donnent presque tout.
2. **Nécessité** : pourquoi chaque donnée est utile, et ce qu'on pourrait enlever.
3. **Risques** pour les enfants et les parents.
4. **Mesures**, puis le risque restant, jugé par le propriétaire.

## Nécessité : premières questions

| Donnée                | Nécessaire ?                             | Piste                                                        |
| --------------------- | ---------------------------------------- | ------------------------------------------------------------ |
| Prénom                | non, un surnom suffit                    | le proposer clairement à la création du profil               |
| Genre                 | pour les accords et les dessins          | garder ; un choix neutre serait un autre sujet               |
| Sourates              | oui, c'est le but de l'application       | accord explicite, et possibilité de relier sans rien imposer |
| Textes libres         | oui, mais imprévisibles                  | rappeler de ne mettre ni nom, ni santé, ni adresse           |
| Malus et leurs motifs | utiles au parent, délicats pour l'enfant | ne jamais les partager entre foyers                          |
| Anciens plans         | utiles au cumul des étoiles              | effacés avec le compte ; durée à réexaminer                  |

## Premiers risques

Gravité et probabilité sont des estimations à discuter.

| Risque                                                                   | Gravité | Probabilité | Mesures en place                                | Ce qui manque                                                        |
| ------------------------------------------------------------------------ | ------- | ----------- | ----------------------------------------------- | -------------------------------------------------------------------- |
| Une autre famille voit un enfant sur Supabase                            | élevée  | faible      | règles d'accès par famille, testées en CI       | tests des invitations                                                |
| Un inconnu utilise une invitation                                        | élevée  | faible      | rien : tout est manuel aujourd'hui              | code à usage unique, confirmation, annulation                        |
| Un foyer lit ou change les données d'un autre par **Firebase**           | élevée  | **moyenne** | clé longue et secrète                           | quitter Firebase (décidé le 2026-12-26)                              |
| Compte parent piraté                                                     | élevée  | faible      | mot de passe de 12 caractères, limite d'essais  | adresse vérifiée, fermeture des autres sessions                      |
| Compte d'administration piraté                                           | élevée  | faible      | double authentification                         | revue des accès tous les trimestres                                  |
| Tablette volée                                                           | moyenne | moyenne     | retrait immédiat depuis le téléphone            | code parent en clair (F-10)                                          |
| Perte de la base                                                         | faible  | moyenne     | la tablette reste la source                     | export chiffré chaque semaine, restauré une fois                     |
| Données gardées trop longtemps                                           | moyenne | **moyenne** | bouton de retrait, effacement d'un enfant       | suppression du compte ; contrôle chaque semaine                      |
| Accord donné sans autorité parentale, ou contre l'avis de l'autre parent | élevée  | faible      | phrase dans l'accord                            | contact pour s'opposer ; familles connues seulement                  |
| Pression sur l'enfant : suivi constant, classement, malus                | moyenne | moyenne     | malus à 0 par défaut, classement en pourcentage | en parler avec l'enfant ; pas de comparaison entre foyers par défaut |
| Accès depuis un pays hors de l'Union                                     | moyenne | faible      | base à Francfort, clauses types                 | texte de l'accord à compléter ; contrat à archiver                   |

**Nouveau partage à analyser : la grande famille.** Les autres familles acceptées voient le prénom ou surnom, le thème, les
journées réussies et les défis des enfants participants. Mesures prévues : accord séparé, choix des enfants, confirmation
par le créateur du code, départ à tout moment, jamais les sourates ni les malus.

## Avis provisoire

Avec les mesures de la dernière colonne, le risque restant paraît acceptable pour une bêta de dix familles connues. **Il
ne l'est pas** si la clé Firebase est partagée avec elles. Si, une fois l'analyse terminée, un risque restait élevé, il
faudrait consulter la CNIL avant d'ouvrir (article 36).

L'analyse est à revoir si la bêta dépasse 10 familles, si un nouveau prestataire arrive, ou si une fonction change le
partage entre foyers.

**Reste à faire** : 🧑 relire [l'analyse](aipd.md), décider des risques restants et la dater. La CNIL propose un
logiciel gratuit, « PIA » ; un document de quelques pages convient aussi, la méthode est libre.
