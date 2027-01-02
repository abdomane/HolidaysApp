# Dossier RGPD avant la bêta

> **État au 2026-12-31**, ajouté sans toucher au texte ni aux cases. Point 4 : l'application n'utilise plus Firebase
> ([ADR 0005](../adr/0005-une-seule-base.md)) ; l'effacement de la base et du projet reste à confirmer par le
> propriétaire. Migration 14 (supprimer son compte) : en production d'après les notes du projet, à contrôler et à
> essayer.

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
| 4. Date de fin de Firebase        | proposé : arrêt le 2026-12-31, effacement le 2027-01-31                             | **oui**, la date |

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
- [ ] 🧑 Même démarche pour le service d'envoi d'e-mails, qui verra les adresses des parents : voir « Resend ».

### Resend, pour les e-mails : en service depuis le 2027-01-02

Resend envoie les e-mails à la place de Gmail, en test et en production, d'après le propriétaire. Expéditeur :
`hello@zahrati.app`. Les parents écrivent à cette même
adresse : Cloudflare transfère leurs messages vers la boîte Gmail. Pages lues le 2027-01-01 :

| Fait                                                                                                          | Source                       |
| ------------------------------------------------------------------------------------------------------------- | ---------------------------- |
| Compte, journaux et contenu des messages sont stockés aux États-Unis, **même avec un envoi depuis l'Irlande** | [régions][rer], [RGPD][reg2] |
| E-mails et journaux gardés 30 jours (offres Free, Pro et Scale), tant que le compte est actif                 | [RGPD][reg2]                 |
| Compte fermé : le reste est effacé sous 90 jours ; les sauvegardes durent 7 jours                             | [RGPD][reg2]                 |
| Aucun réglage n'efface un e-mail déjà envoyé ; un effacement anticipé se demande à Resend                     | [RGPD][reg2]                 |
| Sous-traitant : Plus Five Five, Inc. (États-Unis) ; clauses contractuelles types (SCC) dans le contrat        | [DPA][red], 6.2              |
| Resend se dit aussi certifié pour l'accord Europe–États-Unis (DPF) ; liste officielle **non consultée**       | [DPA][red], 11               |
| Le suivi des ouvertures et des clics est une option ; **éteint** pour `zahrati.app`, contrôlé le 2027-01-02   | [DPA][red], annexe A         |

Les modèles actuels ([MODELES-EMAIL.md](../MODELES-EMAIL.md)) ne contiennent aucune donnée d'enfant. À garder vrai pour
tout nouveau message, celui de l'invitation compris.

- [ ] 🧑 Enregistrer le contrat et la liste des sous-traitants, hors du dépôt.
- [ ] 🧑 **Avant la production** : créer dans Cloudflare le transfert de `hello@zahrati.app` vers Gmail et essayer un message. Le
      2027-01-02, le domaine n'a pas de serveur de réception (MX) : un message envoyé à cette adresse se perd.
- [ ] 🧑 **NON VÉRIFIÉ** : ce que Cloudflare garde des messages transférés, et combien de temps. Sa documentation dit
      seulement qu'il les transmet en temps réel. Une réponse écrite depuis Gmail part de l'adresse Gmail.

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
- [x] 🤖 L'ajouter à l'application, lisible **sans compte**, en français et en arabe (2026-12-26, pas encore publié).
- [ ] 🤖 Ajouter à l'accord : « J'en ai parlé avec mon enfant » et comment l'autre parent peut s'opposer.
- [x] 🤖 Une version courte pour l'enfant, en deux phrases (à la fin de la politique).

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

- [x] 🤖 La rédiger : [aipd.md](aipd.md). Le propriétaire a décidé de la faire le 2026-12-26.
- [ ] 🧑 La relire, juger les risques restants, la dater.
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

### Décidé

Le propriétaire a choisi le 2026-12-26 de **quitter Firebase pour une seule base**. Proposition de dates : arrêt le
**31 décembre 2026**, quand toutes les tablettes sont passées sur Supabase ; base effacée le **31 janvier 2027** au plus
tard. Chez Google, les dernières copies disparaissent dans les mois qui suivent (jusqu'à 30 jours de récupération, puis
180 jours au plus, si le projet entier est supprimé). Passage sans perte :
[conception-grandes-familles.md](conception-grandes-familles.md), section 4.

### Reste à faire

- [ ] 🧑 Confirmer les deux dates.
- [ ] 🧑 Regarder l'adresse de la base : Belgique ou États-Unis ? Ne pas l'écrire dans le dépôt.
- [ ] 🧑 Lister les tablettes qui ont la clé, et prévenir leurs parents de la date.
- [ ] 🤖 Préparer l'arrêt : message sur les tablettes, sauvegarde en texte, effacement en ligne.

## Le nouvel accord `2027-01-e` (2027-01-01)

Il couvre, en une seule demande, deux usages prévus : retrouver un enfant sur une nouvelle tablette, et des totaux sans nom
lus par l'administrateur. La politique ne dit plus que les données servent « seulement » au suivi. Elle nomme aussi Resend
(e-mails). L'écran d'accord ne le nomme pas : il ne cite que Supabase, pour
le lieu des données des enfants, et Resend n'en recevra aucune.

| Situation                                         | Ce qui se passe                                                                                 |
| ------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| Le parent n'a pas encore répondu                  | la base garde l'ancien accord : la tablette envoie et échange comme avant, rien n'est effacé    |
| Son téléphone, pendant ce temps                   | il montre le nouveau texte à la place des enfants ; les demandes se règlent sur la tablette     |
| Il accepte                                        | les enfants reviennent aussitôt ; un seul accord suffit pour la famille                         |
| Il refuse                                         | une confirmation, puis le retrait : envoi arrêté, tablettes retirées, données en ligne effacées |
| Un autre téléphone de la famille a l'ancien texte | il redemande l'ancien accord ; l'accepter remplace le nouveau, qui sera redemandé               |
| Une tablette est à jour, mais pas l'accord        | elle n'envoie aucune donnée nouvelle                                                            |

**La base ne compare pas les versions** : elle vérifie seulement qu'un accord existe et n'est pas retiré. Une tablette ne
peut pas lire la version de l'accord. Les données nouvelles restent donc retenues dans l'application tant qu'une migration
ne lui dit pas que le nouvel accord est donné.

## Promesses à ne pas faire tant que ce n'est pas codé

| Promesse                                | État                           | Avant la bêta ?                                                                        |
| --------------------------------------- | ------------------------------ | -------------------------------------------------------------------------------------- |
| Supprimer son compte soi-même           | codé, migration 14 à installer | **oui**                                                                                |
| Effacement après un retrait             | à la main                      | possible à la main sous 10 familles, avec un contrôle **chaque semaine**               |
| Effacement après 24 mois sans connexion | à coder                        | peut attendre : les premiers comptes datent de décembre 2026, donc rien avant fin 2028 |
| Réponses effacées après 30 jours        | codé, migration 16 à installer | non : cette durée est retirée du texte                                                 |
| Rapports techniques effacés à 30 jours  | codé, migration 17 à installer | avec la publication qui les envoie : la politique le promet                            |
| Retrouver un enfant sur une tablette    | conçu, à coder                 | annoncé comme « prévu » seulement                                                      |
| Totaux sans nom                         | à coder                        | annoncé comme « prévu » seulement                                                      |
| Export des données du compte            | la tablette sait exporter      | peut attendre : à la main, sur demande, sous un mois                                   |

## À vérifier avant l'ouverture au grand public

- [ ] 🧑 **NON VÉRIFIÉ** : envoyer un rapport technique par défaut, sans accord, depuis l'appareil d'un enfant. Détail :
      [conception-erreurs.md](conception-erreurs.md), partie 7.
- [ ] 🧑 **NON VÉRIFIÉ** : un seul accord pour plusieurs usages (suivi et défis, reprise sur une nouvelle tablette, totaux
      sans nom). Faut-il pouvoir accepter l'un et refuser l'autre ?
- [ ] 🧑 **NON VÉRIFIÉ** : demander l'accord pour des usages prévus, avant qu'ils existent. Le texte les annonce comme « pas
      encore disponibles ».
- [ ] 🧑 **NON VÉRIFIÉ** : les totaux sans nom. Sont-ils vraiment anonymes avec dix familles au plus ? Combien de temps les
      garder, et que deviennent-ils après un retrait ? Proposition : un total déjà compté ne change pas.
- [ ] 🧑 **NON VÉRIFIÉ** : Resend. Les clauses types suffisent-elles pour ce transfert vers les États-Unis ? Et sur quelle base
      juridique envoyer une invitation, qui part **avant** que le parent ait donné son accord ? (Déjà vrai avec Gmail.)

[dpa]: https://supabase.com/legal/customer-resources/data-processing-addendum
[faq]: https://supabase.com/legal/privacy-resources/data-residency-and-transfers-faq
[subs]: https://supabase.com/legal/customer-resources/subprocessor-list
[rer]: https://resend.com/docs/dashboard/domains/regions
[reg2]: https://resend.com/security/gdpr
[red]: https://resend.com/legal/dpa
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
