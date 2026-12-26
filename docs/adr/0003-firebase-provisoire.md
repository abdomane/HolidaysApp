# 0003 — Firebase comme synchronisation provisoire

**Statut** : remplacé le 2026-12-26 par [0005](0005-une-seule-base.md).

**Décision** : garder la synchronisation Firebase Realtime Database (REST, clé de famille partagée)
jusqu'à son remplacement par Supabase (phases 1 à 4).

**Conséquences** : pas d'identité de parent (F-08) ; quiconque a la clé lit et écrit toute la famille.
On n'ajoute pas de fonctionnalité à cette synchronisation, on corrige seulement ses défauts.
