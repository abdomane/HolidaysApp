# Étape 7 — Confidentialité et préparation de la bêta

> **2026-12-31** : l'application, ses tests et ses guides ne portent plus de reste de Firebase. La suppression du
> projet Firebase en ligne reste à faire par le propriétaire.

Inventaire à vérifier et appliquer manuellement. Aucun changement de code ni aucune décision juridique n’est fait ici.
Les documents cités sont des instantanés datés : leurs cases et leurs dates ne prouvent pas l’état actuel.

## 1. Réconcilier l’état réel avant de mettre à jour les textes

Plusieurs références décrivent des états différents. Les vérifier avec les tableaux de bord et les appareils, sans
déduire l’état distant des seuls fichiers du dépôt :

- `docs/securite/rgpd-note-courte.md` décrit Firebase comme encore utilisé et les comptes comme à venir.
- `docs/securite/aipd.md` dit que Firebase est abandonné et sa base vide, d’après le propriétaire.
- `docs/securite/rgpd-dossier.md` et `docs/securite/ouverture-beta.md` gardent le calendrier de transition du 31 décembre
  2026 et des cases non cochées ; ce calendrier est à actualiser, pas à considérer comme preuve d’achèvement.
- `docs/MISE-EN-PRODUCTION.md` et `supabase/README.md` sont les références pour les migrations ; leur état en ligne
  reste à confirmer projet par projet. Voir aussi `docs/etapes/ETAPE-3-DOCUMENTATION.md`.
- `docs/securite/conception-invitations.md` et `docs/securite/conception-grandes-familles.md` distinguent les fonctions
  codées, les migrations à installer et les vérifications réelles encore nécessaires.

**À faire** : dresser un état daté (test et production séparément) de Firebase, Supabase, invitations, suppression de
compte, envoi d’e-mails et partage entre familles. Ensuite seulement, corriger les documents qui en dépendent.

## 2. Politique, consentement et textes destinés aux familles

- `docs/securite/politique-confidentialite-projet.md` — projet de politique ; ses conditions de publication et la liste
  des prestataires doivent correspondre aux services réellement utilisés. Vérifier également l’identité et le contact
  qu’il contient avant toute publication.
- `src/ui/views/confidentialite.js` et `src/data/confidentialite.js` — version affichée par l’application et ses
  informations de responsable ; comparer avec le projet documentaire.
- `src/ui/views/accord.js` et `src/data/accord.js` — texte et version du consentement ; confirmer que la version est
  celle réellement demandée avant tout envoi de données.
- `docs/securite/consentement-projet.md` — vérifier les points encore présentés comme à trancher (autorité parentale,
  information de l’enfant, opposition de l’autre parent) et les aligner sur les décisions réelles.
- `docs/traductions-a-relire.md` — faire relire les textes arabes qui seront publiés par un arabophone et reporter le
  statut réel de cette relecture.

Ne pas publier une promesse sur une durée d’effacement ou une fonction tant que son processus réel n’est pas confirmé.
Cette liste est une vérification de cohérence, pas une validation juridique.

## 3. Données, conservation et demandes des parents

- `docs/securite/rgpd-note-courte.md` — comparer les catégories de données et les sous-traitants listés avec le
  fonctionnement actuel ; confirmer les durées, notamment les effacements automatiques encore indiqués « à coder ».
- `docs/securite/rgpd-dossier.md` — compléter les vérifications et pièces à conserver hors du dépôt (contrats, choix
  d’hébergement, procédures de demande et de retrait).
- `supabase/outils/effacer-apres-retrait.sql` — vérifier que la procédure manuelle d’effacement après retrait est
  comprise et réalisable, sans exécuter d’effacement dans le cadre de cet inventaire.
- `docs/securite/conception-invitations.md` — vérifier le traitement des codes expirés, des demandes en attente et des
  comptes retirés ; le document signale notamment un nettoyage à confirmer.
- `docs/securite/comparatif-bases.md` et `docs/securite/ouverture-beta.md` — confirmer qu’une sauvegarde peut être
  restaurée et qu’une procédure existe en cas de perte ou d’incident.

Les délais et obligations sont à confirmer par le propriétaire avec un conseil compétent ; cet inventaire ne les
interprète pas.

## 4. Analyse d’impact et décision d’ouverture

- `docs/securite/aipd-premiere-evaluation.md` — document de cadrage historique.
- `docs/securite/aipd.md` — analyse à relire : les mesures marquées « à faire » ne sont pas acquises par leur présence
  dans le document. Le propriétaire doit évaluer et accepter les risques résiduels ; garder sa version décidée hors du
  dépôt.
- `docs/securite/ouverture-beta.md` — checklist d’ouverture : actualiser le calendrier et chaque état avec une preuve,
  sans inviter de nouvelle famille tant que les conditions que le propriétaire a retenues ne sont pas remplies.
- `docs/securite/conception-invitations.md` — section « Arrêter la bêta » : conserver une procédure opérationnelle pour
  interrompre les invitations et traiter un incident.

## Ordre suggéré

1. Confirmer l’état réel des services et des fonctions, sans publier d’identifiants, de clés ou d’informations de
   familles dans les documents.
2. Mettre à jour les documents de référence pour qu’ils décrivent le même état, en conservant les anciens constats
   comme historiques si nécessaire.
3. Vérifier et faire relire les textes destinés aux familles ; confirmer les prestataires, le contact et les processus
   de retrait/suppression.
4. Relire l’AIPD, consigner la décision du propriétaire hors du dépôt et actualiser la checklist de bêta.
5. Si un point reste incertain, le laisser explicitement bloquant plutôt que le présenter comme terminé.
