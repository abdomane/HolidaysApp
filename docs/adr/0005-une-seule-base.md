# 0005 — Une seule base : Supabase

**Statut** : accepté par le propriétaire le 2026-12-26. Remplace [0003](0003-firebase-provisoire.md).

**Décision** : quitter Firebase. Les défis et les malus passent par Supabase (migrations 11 et 12), avec la même liaison
que le suivi à distance. Le propriétaire indique que la base Firebase est vide : aucun transfert en ligne.

**Conséquences** :

- plus de clé de famille ni de lien d'invitation : une tablette se relie avec un code, depuis le téléphone d'un parent ;
- un malus se donne seulement aux enfants de sa famille ; les défis peuvent réunir une grande famille ;
- retirer un enfant en ligne se fait depuis le téléphone (« Supprimer les données en ligne ») ;
- une tablette encore reliée à Firebase la quitte à la mise à jour : elle garde ses malus et les défis entre ses propres
  enfants, et oublie les enfants des autres tablettes. Les prix déjà gagnés restent.
