# Ouvrir la bêta : conditions et calendrier

**Proposition du 2026-12-26, à valider.** Détails : [conception des invitations](conception-invitations.md) et
[dossier RGPD](rgpd-dossier.md). 🧑 le propriétaire, 🤖 Claude.

« Bêta » : 10 familles au plus, toutes connues du propriétaire, invitées une par une.

## Ce qui bloque

Tant qu'une ligne n'est pas faite, aucune famille de la bêta n'est invitée.

- [ ] 🧑 Les quatre points de la [note RGPD](rgpd-note-courte.md) sont cochés par le propriétaire.
- [ ] 🧑 Une adresse de contact existe et elle est relevée chaque semaine.
- [ ] 🧑 L'arabe de la politique, de l'accord et des nouveaux écrans est relu par un arabophone.
- [ ] 🤖 La politique est lisible sans compte, et le nouvel accord est publié.
- [ ] 🧑 Un service d'envoi d'e-mails est choisi, réglé et essayé.
- [ ] 🤖 Les invitations marchent, testées en français et en arabe, puis essayées sur le projet de test.
- [ ] 🤖 Un parent peut supprimer son compte et sa famille.
- [ ] 🧑 Un moyen de ne pas perdre la base : offre Pro (25 $ par mois et par organisation, prix lu le 2026-12-26) ou export
      régulier, essayé une fois. L'offre Pro évite aussi la mise en pause.
- [ ] 🧑 La règle « pas de clé Firebase partagée » est acceptée.
- [ ] 🤖 Une fiche d'une page : que faire en cas de fuite, et comment fermer les invitations.

## Ce qui peut attendre

- L'effacement automatique après 24 mois : aucun compte n'est concerné avant fin 2028.
- L'effacement automatique après un retrait : à la main, avec un contrôle chaque semaine.
- L'export du compte en un bouton : sur demande.
- Les défis entre familles sur Supabase, le code parent chiffré (F-10), le QR des codes.
- Plus de 10 familles, une version payante, une ouverture au public : une autre décision.

## La famille pilote

Le premier cas concret n'a pas besoin des écrans d'invitation : le script `supabase/outils/rattacher-parent.sql` crée déjà
**une famille à part**. Mais c'est un compte hors du foyer : la note RGPD demande les quatre points **avant**, et la mise en
production prévoit déjà que ces enfants attendent.

**Recommandation** : ne relier aucune vraie tablette de ce foyer avant que le contrat Supabase soit archivé, que la politique
et le nouvel accord soient publiés, que l'analyse d'impact soit faite et que la date de fin de Firebase soit choisie. Si le
compte est déjà créé, il peut rester sans famille : il ne voit rien et n'envoie rien.

En attendant, l'enfant garde l'application sur sa tablette. Si cette tablette a **déjà** la clé Firebase, rien ne change
techniquement, mais son parent doit savoir ce que cette clé partage.

## Calendrier

Le gel va du **8 février 2027** à la fin des vacances d'hiver : reprise le 22 février (zone C), le 1er mars (zone A) ou le
8 mars (zone B). L'année scolaire finit le 3 juillet. Dates du
[calendrier officiel](https://www.education.gouv.fr/calendrier-scolaire-100148), données ouvertes lues le 2026-12-26.
Le tableau prend la date la plus tardive.

| Période                 | 🧑                                                                   | 🤖                                                | Publié sur les tablettes        |
| ----------------------- | -------------------------------------------------------------------- | ------------------------------------------------- | ------------------------------- |
| jusqu'au 10 janvier     | répondre aux décisions ; contact ; archiver le contrat               | rien à coder                                      | non                             |
| 11 au 24 janvier        | relire la politique et l'accord ; faire relire l'arabe               | PR 1 (textes), analyse d'impact complète          | non                             |
| 25 janvier              | décision sur le suivi à distance, **prioritaire sur la bêta**        |                                                   |                                 |
| 26 janvier au 5 février | accord pour publier la PR 1, si tout est relu ; sinon, attendre mars | publication de la PR 1                            | **textes seulement**            |
| 8 février au 7 mars     | choisir et régler le service d'envoi, sur le projet de **test**      | PR 2 et 3 dans `dev`, sans publier                | **gel** : corrections seulement |
| 8 mars au 11 avril      | essayer sur la version d'essai                                       | PR 4 à 7                                          | par petites publications        |
| 12 avril au 16 mai      | essai complet avec deux adresses à soi, en français et en arabe      | corrections, migration en production après accord | oui                             |
| 17 au 30 mai            | relire la liste « Ce qui bloque » ; **oui ou non**                   | vérifier de nouveau les sources du dossier        | corrections seulement           |
| 1er au 13 juin          | inviter 2 ou 3 familles                                              | regarder les refus et les erreurs                 |                                 |
| 14 au 30 juin           | inviter les suivantes, si aucune erreur grave                        |                                                   |                                 |
| 31 août                 | fin de Firebase (option recommandée)                                 | arrêt, puis effacement avant le 30 septembre      |                                 |

Le journal des étoiles (L5) attend aussi la fin du Ramadan, vers le 10 mars. **Recommandation** : faire passer la bêta
avant, car juin est une date fixe et L5 n'en a pas. Ne pas mener les deux de front.

**Si on prend du retard** : le plus tard raisonnable pour ouvrir est la mi-juin, pour que les familles soient installées
avant le 3 juillet. Au-delà, mieux vaut inviter 2 ou 3 familles à la main, avec les mêmes conditions RGPD, et ouvrir les
invitations à la Toussaint.

## Arrêter la bêta

À décider avant d'ouvrir : on arrête les invitations tout de suite si une famille voit les données d'une autre, si une copie
est perdue sans raison connue, ou si une demande de retrait n'est pas traitée en un mois. Marche à suivre :
[conception des invitations](conception-invitations.md), section 13.
