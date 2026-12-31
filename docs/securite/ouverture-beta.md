# Ouvrir la bêta : conditions et calendrier

> **Mention du 2026-12-31**, sans toucher au texte ni aux cases : l'application n'utilise plus Firebase
> ([ADR 0005](../adr/0005-une-seule-base.md)). La suppression du projet reste à faire par le propriétaire.

**Mis à jour le 2026-12-26 avec les réponses du propriétaire : tout finir avant la fin de l'année.** Détails :
[familles et grandes familles](conception-grandes-familles.md), [invitations](conception-invitations.md),
[comparatif des bases](comparatif-bases.md) et [dossier RGPD](rgpd-dossier.md). 🧑 le propriétaire, 🤖 Claude.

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
- [ ] 🧑 Un export chiffré de la base chaque semaine, restauré une fois pour essai ([comparatif](comparatif-bases.md)).
- [ ] 🤖 Toutes les tablettes sont passées de Firebase à Supabase, et plus aucune clé ne circule.
- [ ] 🤖 Une fiche d'une page : que faire en cas de fuite, et comment fermer les invitations.

## Ce qui peut attendre

- L'effacement automatique après 24 mois : aucun compte n'est concerné avant fin 2028.
- L'effacement automatique après un retrait : à la main, avec un contrôle chaque semaine.
- L'export du compte en un bouton : sur demande.
- Le code parent chiffré (F-10), le QR des codes, l'offre payante de la base.
- Plus de 10 familles, une version payante, une ouverture au public : une autre décision.

## La famille pilote

C'est **une famille à part**, dans la même **grande famille** que celle du propriétaire. Ses parents gèrent leur enfant ;
les deux familles partagent seulement les défis. Elle sera la première à essayer le code de grande famille, dès que « Ce
qui bloque » est réglé. D'ici là, son compte peut exister sans famille : il ne voit rien et n'envoie rien.

## Calendrier : fini le 31 décembre 2026

« Avant l'année prochaine » est compris comme **avant le 1er janvier 2027**. Le journal des étoiles (L5) n'est **pas** dans la
publication du 31 : le propriétaire a décidé le 2026-12-26 de le garder dans `dev` seulement. Les comptes des parents passent
en premier.

| Jour    | 🤖                                                                              | 🧑 le jour même                                                                   |
| ------- | ------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| sam. 26 | décisions reportées dans les documents                                          | confirmer la règle des malus ; créer le compte Gmail ; trouver un relecteur arabe |
| dim. 27 | PR 1 et 2 : grandes familles, défis et malus dans la base                       | dire oui aux migrations 11 et 12 sur le projet de **test**                        |
| lun. 28 | PR 3 et 4 : e-mails, mot de passe oublié, passage de Firebase à Supabase        | régler l'envoi d'e-mails sur le projet de test ; archiver le contrat Supabase     |
| mar. 29 | PR 5 et 6 : écrans, politique, accord, suppression du compte ; analyse d'impact | envoyer les textes arabes au relecteur                                            |
| mer. 30 | corrections                                                                     | essai complet avec deux adresses et deux tablettes ; relire politique et analyse  |
| jeu. 31 | production, passage des tablettes, puis retrait de Firebase (PR 7)              | dire oui à la publication ; cocher les quatre points ; inviter la famille pilote  |

La base Firebase est fermée dès que la dernière tablette est passée, puis effacée le **31 janvier 2027**.

**Ce qui peut faire manquer la date** ne se code pas : la relecture de l'arabe, l'essai complet, et les quatre points RGPD.
Si l'un manque le 31, le code est prêt et les tablettes du propriétaire l'utilisent, mais **aucune autre famille n'est
invitée** avant qu'il soit fait. Le gel commence le 8 février 2027 : janvier reste libre pour corriger.

## Arrêter la bêta

À décider avant d'ouvrir : on arrête les invitations tout de suite si une famille voit les données d'une autre, si une copie
est perdue sans raison connue, ou si une demande de retrait n'est pas traitée en un mois. Marche à suivre :
[conception des invitations](conception-invitations.md), section 13.
