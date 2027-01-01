# Suivre l'effacement automatique, et être alerté

**Statut : étude du 2027-01-01, choix validés le même jour.** Le passage quotidien et son journal (migration 16), l'écran
et le veilleur sont codés ; rien n'est installé ni allumé. Étapes : [MISE-EN-PRODUCTION.md](../MISE-EN-PRODUCTION.md).

## 1. Recommandation

**Les deux, plus un veilleur à l'extérieur.** Chaque pièce couvre ce que les autres ne voient pas :

| Pièce                                 | Ce qu'elle fait                         | Ce qu'elle ne voit pas                    |
| ------------------------------------- | --------------------------------------- | ----------------------------------------- |
| a) un écran dans la page `admin`      | montre ce qui attend et le dernier état | rien, si personne n'ouvre la page         |
| b) un passage quotidien et un journal | efface, compte, note les erreurs        | son propre arrêt : muet, il n'écrit rien  |
| c) une tâche GitHub, chaque jour      | demande « tout va bien ? » de dehors    | le détail : elle ne reçoit que oui ou non |

L'écran seul ne suffit pas : l'effacement dépendrait de ta mémoire. Le passage seul non plus : une panne se verrait au
bout de semaines. Si tu n'en gardes qu'un en plus du passage, garde **le veilleur** : il vient te chercher.

## 2. Savoir que le passage ne tourne plus

La base note l'heure de chaque passage. Le suivi compare cette heure à maintenant : **plus de 26 heures, c'est un
retard**, quelle que soit la cause (tâche arrêtée, erreur, `pg_cron` en panne). Il compte aussi les familles dont la date
est dépassée d'un jour et qui ont encore des données. Mais si la base est en pause, elle ne peut rien dire : seul un
veilleur extérieur le voit, parce qu'elle ne répond pas.

## 3. Te prévenir si tu n'ouvres pas la page

| Moyen                                | Coût            | Secret à garder          | Données envoyées     | Si la base est en pause |
| ------------------------------------ | --------------- | ------------------------ | -------------------- | ----------------------- |
| **Tâche GitHub qui échoue** (choisi) | gratuit         | aucun nouveau            | « ok » ou « alerte » | alerte                  |
| E-mail envoyé par la base            | gratuit         | mot de passe de la boîte | le texte de l'e-mail | silence                 |
| Service de surveillance extérieur    | souvent gratuit | un compte de plus        | « ok » ou « alerte » | alerte                  |

La tâche appelle une petite fonction publique de la base, avec la clé déjà publique de l'application. Réponse : un
seul mot, **ni nombre, ni famille, ni date**, car les journaux du dépôt sont publics. « Alerte », retard ou absence de
réponse : la tâche échoue et GitHub t'écrit. Trois limites :

- GitHub écrit à la personne qui a changé l'horaire en dernier, si ses notifications Actions sont allumées [1].
- Dans un dépôt public, une tâche planifiée s'éteint après 60 jours sans activité [2]. L'écran garde donc son utilité.
- Elle peut partir en retard. Ce n'est pas gênant pour un contrôle par jour.

**Éteinte par défaut.** GitHub lance la tâche depuis `dev`, dès la fusion, alors que la migration arrive plus tard en
production. Elle ne démarre donc que si la variable du dépôt `VEILLEUR_EFFACEMENT` vaut `oui`. C'est le plus simple :
un réglage dans GitHub, ni code ni secret, et le même sert à l'éteindre.

**Ce qu'elle répond selon le mode :**

- `actif` ou `blanc` : « ok » si le passage de la nuit a eu lieu sans erreur. En mode `blanc`, rien n'est effacé, et c'est
  voulu. Mais dès qu'une famille attend depuis plus d'un jour de trop, c'est « alerte » : sa demande n'est pas tenue.
- `arret` : « alerte », tout de suite et chaque jour. Un arrêt oublié ferait dépasser le délai promis. Pour un arrêt long
  et voulu, éteindre aussi le veilleur.

Les trois mots sont détaillés dans le guide. L'écran reçoit le même état que le veilleur : ils ne se contredisent jamais.

## 4. Des boutons ?

- **« Lancer maintenant » : non.** Un clic effacerait pour toujours, depuis une page ouverte avec un mot de passe. Le gain
  est nul : le passage suivant est dans moins d'un jour.
- **« Suspendre » : pas au début.** Une ligne dans Supabase suffit, `select private.regler_effacement('arret');`. Un
  bouton oublié sur « suspendu » ferait dépasser le délai promis aux parents. S'il vient un jour, la pause devra être
  signalée en rouge. Un bouton « reprendre » n'effacerait rien avant la nuit.

L'écran ne fait donc que **lire**.

## 5. L'écran

```text
┌ Effacement des données ────────────────────────┐
│ Actif : efface chaque nuit                     │
│ Dernier passage : vendredi 1 janvier, 04:17    │
│                                                │
│ ✔ Rien à signaler                              │
│   (ou ⚠ « Bloqué : trop d'un coup… »)          │
│                                                │
│ En attente                                     │
│   8 janvier ............ 1 famille             │
│                                                │
│ Derniers passages            lignes   résultat │
│   1 janv.  retraits (1)        42     effacé   │
│            réponses             6     effacé   │
│            comptes              0     effacé   │
│            codes                3     effacé   │
│   31 déc.  retraits             0     erreur   │
└────────────────────────────────────────────────┘
```

Page `admin/`, bouton « Effacement des données » (`src/admin/effacement.js`). Il lit `public.suivi_effacement()`, réservée
à l'administrateur : mode, retard, alerte, attente par date, journal. Jamais un prénom, un e-mail ni un identifiant. Il
montre les 7 derniers passages, en français et en arabe.

## 6. Le garde-fou

Au-delà de **2 familles** ou de **5 comptes jamais confirmés** en un passage, rien n'est effacé, d'aucun type, et une
alerte est écrite. Avec quelques familles, trois retraits en une nuit ressemblent plus à une erreur qu'à la vie normale.
Le blocage revient chaque nuit tant que tu n'as pas vérifié. Le seuil se relève avec le nombre de familles.

## 7. Ce que dit la documentation de Supabase

- **`pg_cron`** : la page de Supabase Cron n'annonce aucune limite selon l'offre, sans citer l'offre gratuite [3]. À voir
  sur le projet de test. En local, l'extension s'installe et la tâche efface bien toute seule : essayé.
- **Pause** : un projet gratuit peu actif pendant 7 jours peut être mis en pause, après un e-mail [4]. La page ne dit pas
  ce que devient `pg_cron`. La base est alors arrêtée : nous comptons qu'**aucun effacement n'a lieu**. À la reprise, le
  passage suivant rattrape tout, sous le garde-fou. Rien ne dit que la tâche suffit à éviter la pause ; l'appel quotidien
  du veilleur y aide peut-être.
- **Planificateur arrêté** : cela arrive, et se voit au retard. Le remède est un redémarrage de la base [5].

## 8. Choix validés par le propriétaire (2027-01-01)

1. Le veilleur GitHub et son e-mail : **oui**.
2. L'écran : **oui**, en lecture seule, sans bouton « lancer » ni « suspendre ».
3. Le garde-fou à 2 familles et 5 comptes jamais confirmés par passage : **d'accord**.
4. Une réponse jamais reçue par une tablette : **effacée 30 jours après sa date limite**.
5. Un défi créé par une autre famille garde le numéro au hasard et les points de l'enfant parti, sans prénom : **on n'y
   touche pas**, le défi de l'autre famille reste juste.

Sources, lues le 2027-01-01 :
[1](https://docs.github.com/en/actions/concepts/workflows-and-actions/notifications-for-workflow-runs),
[2](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/disable-and-enable-workflows),
[3](https://supabase.com/docs/guides/cron),
[4](https://supabase.com/docs/guides/platform/free-project-pausing),
[5](https://supabase.com/docs/guides/troubleshooting/pgcron-debugging-guide-n1KTaz).
