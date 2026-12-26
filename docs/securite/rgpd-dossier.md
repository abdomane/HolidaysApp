# Dossier RGPD avant la bêta

**Préparé le 2026-12-26. Ce n'est pas un avis juridique.** Il reprend un par un les quatre points de la
[note courte](rgpd-note-courte.md). **Aucune case n'y est cochée** : c'est au propriétaire de le faire, une fois
satisfait.

🧑 le propriétaire, 🤖 Claude. « Vérifié » veut dire : lu sur la page officielle citée, le 2026-12-26. La date de la page
est indiquée quand elle l'affiche.

## En bref

| Point                             | État au 2026-12-26                                                                  | Bloque la bêta ? |
| --------------------------------- | ----------------------------------------------------------------------------------- | ---------------- |
| 1. Contrat Supabase et transferts | contrat trouvé et lu ; à archiver ; l'accord de l'application est incomplet         | **oui**          |
| 2. Politique de confidentialité   | [projet écrit](politique-confidentialite-projet.md) ; contact et relecture manquent | **oui**          |
| 3. Analyse d'impact (AIPD)        | [première évaluation](aipd-premiere-evaluation.md) : **à faire**                    | **oui**          |
| 4. Date de fin de Firebase        | trois options ci-dessous                                                            | **oui**, la date |

## Avant tout : l'application sort du cadre familial

Le RGPD ne s'applique pas à une activité « strictement personnelle ou domestique » (article 2, paragraphe 2, c). Proposer
un service à d'autres foyers, avec leurs enfants, ne rentre probablement plus dans ce cas. **Par prudence, ce dossier
suppose que le RGPD s'applique et que le propriétaire est le responsable du traitement.**

Conséquences en plus des quatre points :

- **Registre** (article 30) : l'exception pour les petites structures ne joue pas avec des données sensibles. Une page
  suffit ; le tableau de la note courte en contient l'essentiel. 🤖 à rédiger, 🧑 à tenir.
- **Fuite de données** (articles 33 et 34) : prévenir la CNIL dans les 72 heures si possible, sauf absence de risque, et
  les parents si le risque est élevé. Il faut donc pouvoir écrire à chaque parent. 🤖 une fiche d'une page.
- **Demandes des parents** (article 12) : répondre sous un mois.

Source : [texte du RGPD sur le site de la CNIL](https://www.cnil.fr/fr/reglement-europeen-protection-donnees).

## Point 1 : contrat de sous-traitance (DPA) Supabase et transferts hors de l'Union

### Vérifié

| Fait                                                                                                         | Source                                  |
| ------------------------------------------------------------------------------------------------------------ | --------------------------------------- |
| Le contrat complète et fait partie des conditions d'utilisation : il s'applique dès leur acceptation         | [DPA][dpa], introduction                |
| Accepter les conditions vaut signature des clauses contractuelles types (SCC) européennes                    | [DPA][dpa], 12.2                        |
| Les convictions religieuses figurent parmi les données sensibles que le contrat prévoit                      | [DPA][dpa], définitions et annexe 3     |
| La base principale et ses sauvegardes restent dans la région choisie                                         | [DPA][dpa], 6.1                         |
| **Tout ne reste pas dans l'Union** : support, journaux, mesures d'usage et comptes clients peuvent en sortir | [FAQ résidence][faq], 2026-10-06        |
| Le sous-traitant est à Singapour ; sa filiale américaine assure le support. Transferts encadrés par les SCC  | [FAQ résidence][faq], 2026-10-06        |
| Les journaux sont stockés dans des centres situés dans l'Union                                               | [FAQ résidence][faq], 2026-10-06        |
| Liste des sous-traitants ultérieurs : Amazon (hébergement), Cloudflare, et d'autres, surtout aux États-Unis  | [liste][subs], 2026-10-12               |
| Un changement de cette liste est annoncé 30 jours avant, **si on s'abonne** ; 5 jours pour s'opposer         | [DPA][dpa], 6.3                         |
| Incident de sécurité : prévenu sans retard, si possible sous 48 heures                                       | [DPA][dpa], 10.1                        |
| Projet supprimé : données effacées sous 30 jours, journaux 365 jours au plus                                 | [DPA][dpa], 11.2                        |
| Une fonction du serveur s'exécute dans la région la plus proche de l'appelant, sauf si on la force           | [Regional Invocations][reg], 2026-11-18 |
| Offre gratuite : pas de sauvegarde automatique ; offre Pro : 7 jours                                         | [Backups][bak], 2026-11-12              |
| Offre gratuite : mise en pause après 7 jours de faible activité                                              | [Pausing][pau], 2026-09-22              |

### Pas vérifié

- La **date de version** du contrat : la page ne l'affiche pas dans le texte lu.
- L'**analyse des transferts** (« TIA ») : l'adresse connue (version du 14 mars 2025) ne renvoie plus de PDF. Supabase
  dit qu'elle existe ; elle est à demander.
- Ce que l'organisation Supabase du propriétaire a accepté, et à quelle date : visible dans son tableau de bord seulement.

### Ce que cela change dans l'application

Le texte de l'accord dit : « chez Supabase, à Francfort, dans l'Union européenne ». C'est vrai pour la base, **incomplet**
pour le support et les données techniques. Il manque aussi le contact, le lien vers la politique, Firebase quand il est
utilisé, et l'avis de l'enfant (point 2). Le sens change : **nouvelle `VERSION_ACCORD`**, donc un nouvel accord de chaque
famille, la tienne comprise. Le suivi sur le téléphone reste fermé jusque-là. À publier hors du gel.

### Reste à faire

- [ ] 🧑 Enregistrer en PDF, avec la date, le contrat et la liste des sous-traitants. Les garder hors du dépôt.
- [ ] 🧑 S'abonner aux changements de la liste, et demander la « TIA » à `privacy@supabase.io`.
- [ ] 🧑 Vérifier que l'adresse e-mail du compte Supabase est lue : c'est là qu'arrive une alerte d'incident.
- [ ] 🤖 Préparer le nouveau texte de l'accord (PR 1 de la [conception](conception-invitations.md)).
- [ ] 🤖 Forcer l'exécution des fonctions à Francfort, `relier-tablette` comprise.
- [ ] 🧑 Même démarche pour le service d'envoi d'e-mails, qui verra les adresses des parents.

## Point 2 : politique de confidentialité, avec un contact

### Vérifié

| Fait                                                                                                                                                                               | Source                                      |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- |
| Informations à donner au moment de la collecte : **identité et coordonnées** du responsable, buts, base juridique, destinataires, transferts, durées, droits, retrait, réclamation | RGPD, [article 13][ch3]                     |
| Une donnée qui révèle des convictions religieuses est interdite, sauf exception ; ici, le consentement **explicite**                                                               | RGPD, [article 9][ch2]                      |
| Le responsable s'efforce de vérifier que l'accord vient du titulaire de l'autorité parentale                                                                                       | RGPD, [article 8][ch2]                      |
| Avant 15 ans, accord **conjoint** de l'enfant et du parent, selon la maturité de l'enfant                                                                                          | [CNIL, recommandation 4][cnil4], 2021-06-09 |
| L'accord d'un seul parent suffit, mais l'autre doit **pouvoir s'opposer**                                                                                                          | [CNIL, recommandation 4][cnil4], 2021-06-09 |
| GitHub Pages enregistre l'adresse IP des visiteurs                                                                                                                                 | [GitHub][ghp]                               |
| MyMemory conserve longtemps les textes envoyés et peut les réutiliser                                                                                                              | [conditions MyMemory][mym]                  |

La décision « un seul accord par famille » tient donc, à condition que l'autre parent ait un moyen de s'opposer.

### Deux choses à trancher

1. **Le contact.** Le 2026-12-23, il a été décidé de ne publier aucune adresse. L'article 13 demande l'identité **et** les
   coordonnées du responsable. Recommandation : une adresse créée pour l'application, pas l'adresse personnelle. Le
   dépôt est public : elle y sera lisible.
2. **La traduction MyMemory.** Un prénom peut se trouver dans un texte libre. Recommandation : garder le bouton, avec
   l'avertissement « N'écrivez pas de prénom », ou le masquer pendant la bêta.

### Reste à faire

- [ ] 🧑 Créer l'adresse de contact et relire le [projet](politique-confidentialite-projet.md).
- [ ] 🧑 Faire relire l'arabe par un arabophone.
- [ ] 🤖 L'ajouter à l'application, lisible **sans compte**, en français et en arabe.
- [ ] 🤖 Ajouter à l'accord : « J'en ai parlé avec mon enfant » et comment l'autre parent peut s'opposer.
- [ ] 🤖 Une version courte pour l'enfant, en deux phrases.

## Point 3 : analyse d'impact (AIPD)

### Vérifié

| Fait                                                                                                                  | Source                             |
| --------------------------------------------------------------------------------------------------------------------- | ---------------------------------- |
| Obligatoire si le traitement remplit **au moins deux** des neuf critères européens                                    | [CNIL, questions sur l'AIPD][aipd] |
| « Données sensibles » et « personnes vulnérables (… enfants) » sont deux de ces critères                              | [CNIL, questions sur l'AIPD][aipd] |
| Elle se fait **avant** la mise en œuvre                                                                               | RGPD, [article 35][ch4]            |
| Elle n'est transmise à la CNIL que si le risque restant est élevé                                                     | [CNIL, questions sur l'AIPD][aipd] |
| La liste des traitements dispensés ne montre pas de cas semblable ; en cas de doute, il est recommandé d'en faire une | [CNIL, liste des dispenses][non]   |

**Conclusion** : les deux critères sont remplis, même avec dix familles. L'analyse est à faire. Une page de la CNIL dit
« obligatoirement ». Détails : [aipd-premiere-evaluation.md](aipd-premiere-evaluation.md).

### Reste à faire

- [ ] 🧑 Décider de la faire (recommandé : oui).
- [ ] 🤖 La rédiger à partir de la première évaluation. 🧑 La relire, juger les risques restants, la dater.
- [ ] 🧑 Demander l'avis d'un ou deux parents de la bêta.

## Point 4 : date de fin de Firebase

### Vérifié

| Fait                                                                                                                 | Source                                 |
| -------------------------------------------------------------------------------------------------------------------- | -------------------------------------- |
| Google est sous-traitant ; le contrat est inclus dans les conditions (version du 2024-08-21)                         | [conditions Firebase][fbt]             |
| La région d'une base ne se change pas après sa création                                                              | [Realtime Database][fbl], 2026-12-18   |
| Une adresse en `europe-west1.firebasedatabase.app` est en Belgique ; en `firebaseio.com`, **aux États-Unis**         | [Realtime Database][fbl], 2026-12-18   |
| Google peut traiter des données partout où il a des installations ; il s'appuie sur l'accord Europe–États-Unis (DPF) | [vie privée Firebase][fbp], 2026-11-16 |
| Adresses IP gardées quelques jours                                                                                   | [vie privée Firebase][fbp], 2026-11-16 |
| Une donnée effacée quitte les systèmes de Google en 180 jours au plus                                                | [conditions Firebase][fbt], 6.1        |

L'accord Europe–États-Unis était en vigueur, avec un recours en cours devant la Cour de justice, aux dernières nouvelles
trouvées (juin 2026). À revérifier avant l'ouverture.

### Options

| Option                              | Pour                                                                                    | Contre                                                                     |
| ----------------------------------- | --------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| A. **31 mai 2027**                  | la bêta s'ouvre sans aucun Firebase                                                     | plus de défis entre tablettes pendant l'été, sauf s'ils sont refaits avant |
| B. **31 août 2027** (recommandé)    | les défis de l'été sont gardés pour la famille ; du temps pour les refaire sur Supabase | un été de plus avec une clé partagée, sans identité ni rôles               |
| C. « Quand Supabase le remplacera » | aucune contrainte                                                                       | ce n'est **pas une date** : le point 4 ne serait pas rempli                |

**Avec l'option B** :

- dès maintenant, **aucune nouvelle famille** sur Firebase, sauf l'exception écrite pour la famille pilote ;
- 1er juin 2027 : point d'étape sur les défis dans Supabase ;
- 31 août 2027 : arrêt, **même si les défis ne sont pas prêts** ;
- 30 septembre 2027 au plus tard : base supprimée. Chez Google, les dernières copies disparaissent dans les mois qui
  suivent (jusqu'à 30 jours de récupération, puis 180 jours au plus, si le projet entier est supprimé).

### Reste à faire

- [ ] 🧑 Choisir la date.
- [ ] 🧑 Regarder l'adresse de la base : Belgique ou États-Unis ? Ne pas l'écrire dans le dépôt.
- [ ] 🧑 Lister les tablettes qui ont la clé, et prévenir leurs parents de la date.
- [ ] 🤖 Préparer l'arrêt : message sur les tablettes, sauvegarde en texte, effacement en ligne.

## Promesses à ne pas faire tant que ce n'est pas codé

| Promesse                                | État                      | Avant la bêta ?                                                                        |
| --------------------------------------- | ------------------------- | -------------------------------------------------------------------------------------- |
| Supprimer son compte soi-même           | à coder                   | **oui**                                                                                |
| Effacement après un retrait             | à la main                 | possible à la main sous 10 familles, avec un contrôle **chaque semaine**               |
| Effacement après 24 mois sans connexion | à coder                   | peut attendre : les premiers comptes datent de décembre 2026, donc rien avant fin 2028 |
| Réponses effacées après 30 jours        | à coder                   | oui, petit travail ; sinon retirer cette durée du texte                                |
| Export des données du compte            | la tablette sait exporter | peut attendre : à la main, sur demande, sous un mois                                   |

[dpa]: https://supabase.com/legal/customer-resources/data-processing-addendum
[faq]: https://supabase.com/legal/privacy-resources/data-residency-and-transfers-faq
[subs]: https://supabase.com/legal/customer-resources/subprocessor-list
[reg]: https://supabase.com/docs/guides/functions/regional-invocation
[bak]: https://supabase.com/docs/guides/platform/backups
[pau]: https://supabase.com/docs/guides/platform/free-project-pausing
[ch2]: https://www.cnil.fr/fr/reglement-europeen-protection-donnees/chapitre2
[ch3]: https://www.cnil.fr/fr/reglement-europeen-protection-donnees/chapitre3
[ch4]: https://www.cnil.fr/fr/reglement-europeen-protection-donnees/chapitre4
[cnil4]: https://www.cnil.fr/fr/recommandation-4-rechercher-le-consentement-dun-parent-pour-les-mineurs-de-moins-de-15-ans
[ghp]: https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages
[mym]: https://mymemory.translated.net/terms-and-conditions
[aipd]: https://www.cnil.fr/fr/ce-quil-faut-savoir-sur-lanalyse-dimpact-relative-la-protection-des-donnees-aipd
[non]: https://www.cnil.fr/fr/liste-traitements-aipd-non-requise
[fbt]: https://firebase.google.com/terms/data-processing-terms
[fbl]: https://firebase.google.com/docs/database/locations
[fbp]: https://firebase.google.com/support/privacy
