# Modèle de données

## Sur l'appareil : `localStorage`, clé `mesVacances.v2`

L'ancienne clé `mesVacances.v1` est migrée au démarrage si `v2` est absente.

À part, et jamais dans la sauvegarde exportée : `zahrati.rapports` (`non` : le parent refuse les rapports techniques ; gardée
par « Tout effacer ») et `zahrati.erreurs` (les rapports qui attendent ; effacée par « Tout effacer »). Voir
[conception-erreurs.md](securite/conception-erreurs.md).

```
store = {
  v: 4,                                   // 3 : plans de vacances (kid.pl) ; 4 : passé acquis (journée.g)
  lang: 'fr' | 'ar',
  pin: '1234' | '',                        // code parent en clair (F-10)
  cur: identifiant du profil affiché,
  kids: [ kid, … ],                        // 8 au plus
  fam:  { defis, malus, enfants, dirty, ap? },  // copie locale de la base en ligne ; ap : la liaison qui l'a remplie
  mty:  [ { id, k, t, a?, v } ]            // motifs de malus, 12 au plus ; t français, a arabe (facultatif)
}

kid = {
  id,                                      // local : 'k1', 'k…'
  gid,                                     // identifiant partagé avec la famille
  ok,                                      // profil créé
  prix: [ { id, t, v, at } ],
  pl: [ { s, d, rec, old, dem? } ],        // autres plans de vacances, 11 au plus
  s: { pid, t, ta?,                        // identifiant, titre en français et titre en arabe (facultatif)
       name, g: 'f'|'m', theme, start, end, per, cdl, goal,
       tasks: [ 'h','j','l','e','a','c…' ],
       cust: { id: { t, ic, col, note, k, lg } },   // lg : 'en' | 'fr' | 'ar' | ''
       pcm: { id: 0..10 },                 // pièces d'or d'une mission faite hors de la liste du jour (1 si absent)
       types: { date: 'n'|'c'|'d'|'r' },
       mem: { n, a, b },                   // sourate, versets a à b
       rev: { t, auto, j, l: [ n° de sourates ] } },
  d: { 'AAAA-MM-JJ': journée },
  rec: { d, at, n, a, b, s } | null,       // récitation en cours ; s : jours suivants, à 2 étoiles
  old: [ récitations ],
  dem: { at, n, a, b, s, f?, e? },         // « J'ai récité », facultatif. at : heure de la déclaration ; f : jours dont
                                           // la fleur attend la réponse ; e : absent (attend le parent), 'non' (« Pas
                                           // encore »), 'ok' (confirmée, à fêter). Dans la copie en ligne
                                           // seulement avec le nouvel accord, comme conn
  conn: [ n° de sourates ],                // sourates déjà connues, facultatif
  bonus, seen: [ badges vus ],
  rw: { list, req, got }                   // catalogue, demandes, obtenues ; chaque nom : t (français), a (arabe, facultatif)
  ba: { list, req, got, conv, creq }       // pièces d'or : catalogue des bonnes actions, déclarées,
                                           // validées (n pièces), converties (p, multiple de 4), demandes.
                                           // Pièces possédées = validées + missions hors liste (calculées) − converties
}

journée = {
  tk: [ tâches de ce jour-là ],
  goal: 1..6,                              // histoires demandées ce jour-là
  g: { e: {tâche: 1}, p: {tâche: pièces}, f: 1 },  // jour passé : ce qu'il a rapporté, acquis
  h: { n, at, p, r },                      // mémorisation
  j: [ n° de sourates révisées ],
  l: [ { t, at } ],                        // histoires
  e: { p, b },                             // pages, cahier
  a: { k, m, n },                          // anglais
  x: { idTâche: { k, n, at, m } }          // tâches libres, m : minutes (si langue)
}
```

**Un plan sans mémorisation** garde dans `mem` la valeur de repli (Al-Hashr, 1 à 24), jamais montrée ; **sans
révision**, `rev` est vide. « Aucune sourate choisie » n'a pas de champ : `src/core/choix-sourates.js` le déduit (mission
absente du plan, valeur de repli intacte ou Juz Amma entier, aucune trace de récitation ni de journée). Conséquence : si
un parent retire Al-Hashr 1 à 24 avant que rien ne soit noté, puis remet la mémorisation, la sourate lui est redemandée.

Dates calendaires locales `AAAA-MM-JJ` ; horodatages en millisecondes.

Autres clés : `mesVacances.illisible.<horodatage>` (données non lues, mises de côté),
`mesVacances.avantRestauration` (état précédant la dernière restauration), `mesVacances.avantPlans` et
`mesVacances.avantAcquis` (données d'avant les versions 3 et 4). La dernière est retirée si la place manque pour
enregistrer.

## En ligne (Supabase) : défis, malus et groupes

Tables des migrations 11, 12 et 15, fermées en direct. La tablette passe par `echanger_famille(p_envoi)` :

```
envoi   = { enfants: { gid: { p: { n, g, th }, j: { date: [faites, demandées, complète] },
                              m?: { mission: { date: quantité } } } },   // missions des défis en cours seulement
            defis:   { id: { id, t, ty: 'c'|'e', m?, d1, d2, k: [gid], pr, b, o, u, x, fin } },
            malus:   { gid: { id: { id, d, k, t, a?, v, r, x, at, u } } },
            retires: [ gid ] }                   // profils supprimés sur la tablette
réponse = { enfants: { gid: { p, j, m?, fa } },      // fa : de la même famille
            defis:   { id: { …, au } },          // au : créé par une autre famille
            malus }                              // ceux de la famille seulement
```

En cas de conflit, l'entrée au `u` le plus récent l'emporte. `x: 1` marque une suppression. Un enfant que le parent n'a
pas relié ne part pas. Les autres familles ne voient que les enfants « partagés » par leurs parents, dans un groupe commun.

Le téléphone lit `mes_groupes()` et `mes_defis()`, puis agit par `creer_defi`, `clore_defi`, `supprimer_defi`,
`partager_enfant`, `renommer_groupe`… (migration 15). Dans `mes_defis()`, `gr` est le groupe d'un défi (rien : la
famille), ou la liste des groupes où un enfant est partagé.

## En ligne (Supabase) : les plans de vacances

Table `reglages`, genre `plan`, une ligne par plan d'un enfant ; `local_id` est le `pid` du plan. La tablette et le
téléphone des parents l'écrivent.

```
contenu = { t, ta?, start, end, per, cdl, goal, tasks, cust, pcm, types, mem: {n, a, b}, rev: {t, auto, j, l} }
```

Liste blanche : ni journées, ni récitations, ni prénom, genre ou thème. Plan retiré : `actif` faux et `contenu` réduit
à `{start, end}`. La base refuse un champ inconnu, deux plans d'un enfant aux mêmes dates, un 13e plan, et pour un
parent tout autre changement que le nom d'un plan terminé. La copie d'un enfant porte `plans: true` quand sa tablette
sait recevoir un plan.

## Partager une sauvegarde

Une sauvegarde exportée ne contient ni code parent, ni clé de famille, ni données des autres tablettes. Elle
garde les identifiants `gid`, les malus et les défis des enfants de la tablette. Elle reste personnelle.
Passe-la d'abord par `node scripts/anonymiser.mjs entree.json sortie.json`, puis relis le résultat.
