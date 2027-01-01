# 0007 — Une architecture qui grandit par paliers

**Statut** : direction acceptée par le propriétaire le 2026-12-31. Chaque palier demande encore son accord avant d'être
construit ou payé. Aujourd'hui, l'application est au palier 0 : rien de ce qui suit n'est codé.

**Décision** : pouvoir grandir jusqu'à des millions d'utilisateurs, sans payer ni compliquer avant d'en avoir besoin.
Le principe : **le serveur ne travaille que quand quelque chose change**. La tablette calcule sur place et marche hors
connexion ; le serveur garde les copies et transmet les changements.

## Les pièces

```mermaid
flowchart TD
  T[Tablettes et téléphones] -->|fichiers de l'application| CDN[CDN Cloudflare]
  T -->|échanges| P[Porte d'entrée : répartition, limites, régulateur]
  P --> V[Cache des numéros de version]
  P --> S[Services sans mémoire]
  S -->|écrire| B[(Base Postgres principale)]
  S -->|lire| R[(Réplicas)]
  B -.->|copie continue| R
  S --> F[File d'attente : e-mails, effacements]
  S --> A[Annuaire famille → base]
  A -.->|palier 3| D[(Bases réparties)]
```

- **CDN Cloudflare** : sert les fichiers de l'application. Il est déjà en place ([0006](0006-zahrati-app.md)).
- **Porte d'entrée** (Cloudflare Workers) : répartit la charge et limite le nombre de demandes par appareil.
- **Régulateur** : le serveur donne à chaque tablette le délai avant son prochain échange. Il l'allonge quand il est
  chargé, avec un décalage au hasard pour que les tablettes ne reviennent pas toutes ensemble.
- **Cache des numéros de version** : la tablette envoie le numéro qu'elle connaît. S'il n'a pas changé, la réponse est
  « rien de nouveau », sans toucher à la base.
- **Services sans mémoire** : n'importe quel serveur peut répondre à n'importe quelle demande.
- **Base principale** pour écrire, **réplicas** pour lire.
- **File d'attente** : les e-mails et les effacements se font après la réponse, et se retentent.
- **Bases réparties** par `famille_id`, avec un annuaire qui dit dans quelle base est chaque famille.
- **Partout** : erreurs, mesures, alertes et sauvegardes.

## Les paliers

Les seuils sont **estimés, jamais mesurés**.

| Palier | Familles        | Déclencheur                                                        |
| ------ | --------------- | ------------------------------------------------------------------ |
| 0      | jusqu'à 300     | c'est l'application d'aujourd'hui                                  |
| 1      | jusqu'à 10 000  | 70 % d'une limite gratuite, ou premières familles inconnues        |
| 2      | jusqu'à 100 000 | base occupée à 60 %, ou réponses au-dessus de 500 ms (95e centile) |
| 3      | au-delà         | une seule grosse base ne suffit plus                               |

Ce que chaque palier ajoute :

- **1** : offre Pro et sauvegardes, régulateur, réponse « rien de nouveau », suivi des erreurs sans donnée d'enfant,
  service d'e-mails professionnel ;
- **2** : porte d'entrée, cache, réplicas, file d'attente ;
- **3** : bases réparties, annonces en temps réel.

« 95e centile » : 95 réponses sur 100 sont plus rapides que ce chiffre. Au palier 1, il n'y a pas encore de porte
d'entrée : c'est la base qui répond « rien de nouveau » et qui donne le délai. La réponse courte réduit les données
envoyées ; seul un délai plus long réduit le nombre de demandes.

## Ce qui s'adapte seul

Demande du propriétaire (2026-12-31) : l'architecture s'adapte seule à la charge, **à la hausse et à la baisse**.
C'est possible presque partout ; la base est le point difficile. Rien de ce tableau n'est construit, à part le CDN.
Les limites ont été lues sur les pages officielles le 2026-12-31.

| Pièce                       | Automatique ?                         | Déclencheur                             | Limite haute                                                      | À la limite                                                        |
| --------------------------- | ------------------------------------- | --------------------------------------- | ----------------------------------------------------------------- | ------------------------------------------------------------------ |
| CDN                         | oui                                   | chaque demande                          | à vérifier                                                        | l'application déjà installée marche sans lui                       |
| Porte d'entrée (Workers)    | oui, dans les deux sens               | chaque demande                          | gratuit : 100 000 par jour ; payant : aucune ([source][wl])       | demandes refusées ; les tablettes gardent leurs données            |
| Régulateur                  | oui, dans les deux sens (à coder)     | temps de réponse, occupation de la base | un délai maximum, à choisir                                       | les nouvelles arrivent plus tard, rien n'est perdu                 |
| File d'attente (Cloudflare) | oui, dans les deux sens               | nombre de messages en attente           | 5 000 messages par seconde, 25 Go, 250 traitements ([source][ql]) | envoi refusé, à retenter ; un message trop vieux part              |
| Disque Supabase (Pro)       | oui, à la hausse seulement            | disque plein à 90 % : + 50 %            | 4 agrandissements en 24 heures ([source][disque])                 | à 95 %, la base passe en lecture seule                             |
| Puissance Supabase          | **non** : une action, et une coupure  | alerte à 60 %                           | taille 48XL ([source][api])                                       | réponses lentes ; le régulateur espace les échanges                |
| Réplicas Supabase           | **non** : une action                  | alerte sur les lectures                 | 2, ou 5 à partir de la taille XL ([source][repd])                 | les lectures ralentissent ; un réplica n'aide jamais les écritures |
| Nouvelle base (palier 3)    | possible, pour les nouvelles familles | base remplie au seuil choisi            | le plafond de dépense                                             | inscriptions en pause, familles actuelles servies                  |
| Déplacer une famille        | **non** : opération contrôlée         | décision humaine                        | une famille à la fois                                             | elle reste où elle est                                             |

### La base : le point difficile

Changer la puissance d'une base Supabase la coupe, en général **moins de 2 minutes**, parfois plus ; Supabase ne le
fait pas seul, à cause de cette coupure ([source][calcul]). Un réplica se crée à la main ou par l'API (en version
bêta), et sa mise en route peut être longue ([source][repd]). Deux voies pour le palier 2 :

- **Voie A, rester sur Supabase.** Une alerte prévient, puis un script agrandit la base par [l'API de gestion][api].
  La baisse se fait de la même façon, à une heure creuse. Pour : aucun déménagement. Contre : une coupure à chaque
  changement, donc pas à chaque pointe ; le script détient une clé très puissante, à protéger.
- **Voie B, une base Postgres à puissance automatique.** [Neon][neon] monte et descend sans redémarrage entre deux
  bornes choisies, jusqu'à 16 unités (64 Go de mémoire) ; il a une région à Francfort ([source][neonr]) et coûte 0,106
  $ ou 0,222 $ par unité et par heure ([source][neonp]). [Aurora Serverless][aurora] fait de même, de 0 à 384 unités ;
  prix à vérifier. Contre : un déménagement. Les tables et les fonctions SQL suivent, mais les comptes, l'identité
  utilisée par les règles d'accès, l'API et les deux fonctions du serveur sont à rebrancher et à retester. Il faut
  aussi un nouveau contrat de sous-traitance et une politique à jour. Coût en temps et en argent : à chiffrer.

**Recommandation, à trancher par le propriétaire** : la voie A au début du palier 2, avec une base un peu trop grande
plutôt que juste. Le régulateur absorbe les pointes en attendant, et les tablettes supportent une coupure de 2
minutes. Essayer la voie B sur des données fabriquées pendant l'essai de charge du palier 2, et y passer si la charge
change trop vite pour des agrandissements à la main. La voie A seule ne remplit pas toute la demande : la base n'y
suit pas la charge minute par minute.

### Les bases réparties (palier 3)

Créer une base et y inscrire les **nouvelles** familles peut s'automatiser : l'annuaire dit où elles vont.
**Déplacer** une famille reste une opération contrôlée : arrêter ses échanges, copier, comparer, changer l'annuaire,
puis effacer l'ancienne copie. Ses tablettes travaillent hors connexion pendant ce temps. Rien ne se regroupe seul à
la baisse.

### Les garde-fous

Une architecture qui grandit seule peut aussi **faire monter la facture seule**, après une attaque ou un bug. À chaque
palier :

- **un plafond et une alerte par e-mail**, dont le propriétaire fixe les montants avant la mise en route ;
- **Cloudflare** : le plafond des Workers refuse les demandes une fois atteint. Il est approximatif et ne couvre pas
  tous les produits ([source][plafond]) ;
- **Supabase** : le « Spend Cap » de l'offre Pro limite le trafic et le disque, mais **pas** la puissance ni les
  réplicas, et il n'envoie pas d'alerte de dépense ([source][cap]). Laissé actif, il bloque aussi l'agrandissement du
  disque au-delà de 8 Go ([source][disque]). Le script de la voie A a donc sa propre taille maximum ;
- **base automatique** : la borne haute de puissance sert de plafond ;
- **limites par appareil** à la porte d'entrée, pour qu'une seule source ne consomme pas tout.

**À la limite, on ralentit avant de couper** : le régulateur espace les échanges, et les tablettes continuent hors
connexion. Si la porte d'entrée elle-même refuse, la tablette ne reçoit plus de délai : elle doit alors allonger le
sien toute seule. C'est le cas depuis le passage à 15 minutes : après un échec, elle réessaie après 1, 2, 4, 8 puis 15
minutes.

## Ce que dit le code aujourd'hui

Lu le 2026-12-31 sur `dev` (`ec3f7a4`) ; le rythme des deux premiers points a changé le même jour.

- Une tablette reliée et visible échange **toutes les 15 minutes**, avec un décalage au hasard
  (`src/sync/rythme.js`), à l'ouverture, au retour, et quelques secondes après un changement. Avant : toutes les 60
  secondes.
- Un second passage, au même rythme, lit les demandes et les listes (`src/sync/supabase/envoi.js`). Un passage coûte
  donc **trois demandes**, pas une, plus les copies qui ont changé. Application cachée, rien ne part, sauf un
  changement en attente.
- `echanger_famille` renvoie **toute la liste** à chaque fois (enfants, défis, malus), même si rien n'a changé
  (`supabase/migrations/20261228000015_plusieurs_groupes.sql:423`).
- Elle prend un **verrou par famille** (même fichier, `:392`) : les tablettes d'une famille passent l'une après l'autre.
- **14 tables sur 18** portent `famille_id`. Les quatre autres : `familles` (son `id` est cet identifiant),
  `grandes_familles`, `decors` et `private.administrateurs`.
- **Aucun rapport d'erreurs** : rien dans `src/` n'envoie les erreurs du navigateur vers un serveur.
- La réponse courte existe déjà pour les décors : la tablette donne l'empreinte de ce qu'elle a
  (`supabase/migrations/20261223000005_decors.sql`, `decors_publies`). C'est le modèle à suivre.

## Le calcul

**Un million de tablettes ouvertes en même temps** :

- toutes les 60 s (l'ancien rythme) : 1 000 000 ÷ 60 ≈ **16 700 échanges par seconde** (environ 50 000 demandes) ;
- toutes les 15 minutes : 1 000 000 ÷ 900 ≈ **1 100 échanges par seconde** (environ 3 300 demandes), sans compter les
  ouvertures et les changements ;
- toutes les 5 minutes : 1 000 000 ÷ 300 ≈ **3 300 petites questions par seconde**, le plus souvent « rien de nouveau ».

**D'où viennent les 100 à 300 familles du palier 0.** Calcul fait à l'ancien rythme, à refaire avec le poids mesuré
d'un échange. Hypothèses : deux tablettes par famille, une heure par jour
chacune, 30 jours, 5 à 10 Ko par échange (les trois demandes ensemble).

- 2 × 60 × 30 = 3 600 échanges par mois, soit 18 à 36 Mo par famille.
- 5 Go ÷ 36 Mo ≈ 140 familles ; 5 Go ÷ 18 Mo ≈ 280. Arrondi : **100 à 300**.
- La taille de la base limite moins : à 1 Mo par famille (estimation de la
  [conception Supabase](../securite/conception-supabase.md)), 500 Mo font environ 500 familles.

Le poids réel d'un échange n'a pas été mesuré, et le téléphone des parents n'est pas compté. C'est la première mesure à
faire.

## Limites citées

Lues sur les pages officielles le 2026-12-31. Elles changent : les relire avant chaque palier.

| Service                     | Limite                                                                                      | Source                              |
| --------------------------- | ------------------------------------------------------------------------------------------- | ----------------------------------- |
| Supabase, gratuit           | base de 500 Mo ; 5 Go sortants par mois, plus 5 Go servis par le cache ; 2 projets actifs   | [prix][prix], [trafic][trafic]      |
| Supabase, gratuit           | pause possible après 7 jours de faible activité ; aucune sauvegarde automatique             | [pause][pause], [sauvegardes][sauv] |
| Supabase, Pro               | 25 $ par mois ; disque de 8 Go et 250 Go sortants compris ; sauvegarde quotidienne, 7 jours | [prix][prix], [sauvegardes][sauv]   |
| Supabase, e-mails           | envoi intégré : 2 par heure, vers l'équipe du projet seulement                              | [e-mails][smtp]                     |
| Supabase, réplicas          | copie en différé ; seules les lectures `GET` y vont, le reste va à la base principale       | [réplicas][repl]                    |
| Supabase, temps réel        | 200 connexions en même temps en gratuit, 10 000 en Pro, plus sur demande                    | [temps réel][rt]                    |
| Cloudflare Workers, gratuit | 100 000 demandes par jour, 10 ms de calcul par demande                                      | [limites][wl]                       |
| Cloudflare Workers, payant  | 5 $ par mois au minimum, 10 millions de demandes comprises, puis 0,30 $ par million         | [prix][wp]                          |
| Cloudflare, limites d'appel | approximatives, et comptées à part dans chaque centre Cloudflare                            | [limites d'appel][wr]               |

À vérifier : le prix des réplicas, l'offre qui permet de traiter les demandes en Europe seulement chez
Cloudflare, et le service d'e-mails à choisir.

## Points délicats

- **Les groupes mélangent plusieurs familles.** Un défi commun ne tient pas dans la base d'une seule famille. Au
  palier 3, les groupes auront leur propre base.
- **Les réplicas ne servent à rien sans changer les échanges.** `echanger_famille` écrit et lit dans le même appel :
  il va toujours à la base principale. Il faudra séparer la lecture. Un réplica a aussi un peu de retard : après une
  écriture, la tablette ne doit pas y relire une version plus ancienne.
- **Le cache ne contourne pas les droits.** Il ne contient que des numéros de version, et la porte d'entrée vérifie
  l'appareil avant de répondre.
- **Les données restent en Europe**, à chaque palier.
- **La politique de confidentialité** est à mettre à jour avant la porte d'entrée : les échanges passeront par
  Cloudflare.
- **Un essai de charge avant chaque palier**, avec des données fabriquées, jamais sur la production.

## Ce qui se prépare dès maintenant

- **Séparer les modules** : toute la synchronisation derrière un seul point. Changer de serveur ne touchera plus les
  écrans.
- **L5, le journal des étoiles** : chaque étoile a un identifiant unique. Un envoi peut se répéter sans compter deux
  fois.
- **Au palier 1** : le régulateur et les numéros de version.

## Écarté pour l'instant

Construire les paliers 2 et 3 tout de suite : ils coûteraient du travail et de l'argent chaque mois, sans utilisateurs
pour en profiter ni mesures pour les régler.

[prix]: https://supabase.com/pricing
[trafic]: https://supabase.com/docs/guides/platform/manage-your-usage/egress
[pause]: https://supabase.com/docs/guides/platform/free-project-pausing
[sauv]: https://supabase.com/docs/guides/platform/backups
[smtp]: https://supabase.com/docs/guides/auth/auth-smtp
[repl]: https://supabase.com/docs/guides/platform/read-replicas
[rt]: https://supabase.com/docs/guides/realtime/limits
[wl]: https://developers.cloudflare.com/workers/platform/limits/
[wp]: https://developers.cloudflare.com/workers/platform/pricing/
[wr]: https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/
[ql]: https://developers.cloudflare.com/queues/platform/limits/
[disque]: https://supabase.com/docs/guides/platform/database-size
[calcul]: https://supabase.com/docs/guides/platform/compute-and-disk
[repd]: https://supabase.com/docs/guides/platform/read-replicas/getting-started
[api]: https://supabase.com/docs/reference/api/introduction
[cap]: https://supabase.com/docs/guides/platform/cost-control
[plafond]: https://developers.cloudflare.com/workers/platform/spend-management/
[neon]: https://neon.com/docs/introduction/autoscaling
[neonr]: https://neon.com/docs/introduction/regions
[neonp]: https://neon.com/docs/introduction/plans
[aurora]: https://docs.aws.amazon.com/AmazonRDS/latest/AuroraUserGuide/aurora-serverless-v2.how-it-works.html
