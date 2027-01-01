# Sauvegarder la base en ligne

Supabase, en offre gratuite, ne fait **aucune sauvegarde**. Une fois par semaine, tu en fais une toi-même : un fichier
chiffré, sur ton ordinateur. Compte dix minutes la première fois, cinq ensuite.

Toi seul peux le faire : Claude ne demande et ne reçoit jamais tes mots de passe.

## 1. Préparer (une seule fois)

1. **Choisis une phrase secrète** : six mots au hasard, sans rapport entre eux, 20 caractères au moins. Elle doit être
   différente de tous tes autres mots de passe.
2. **Range-la à deux endroits** : dans ton gestionnaire de mots de passe, et sur un papier gardé chez toi. Jamais à côté
   des fichiers, jamais dans une conversation. **Si tu la perds, les fichiers sont perdus** : personne ne peut les ouvrir.
3. **Retrouve le mot de passe de la base** de production. Ce n'est pas celui de ton compte Supabase. Si tu ne l'as plus :
   projet `HolidaysApp-PRD`, « Database », « Settings », « Reset database password ». L'application ne s'en sert pas :
   les tablettes et les téléphones continuent de marcher. Attends quelques minutes avant de l'utiliser.

## 2. Exporter (chaque semaine)

1. Ouvre **Docker Desktop** et attends qu'il soit démarré.
2. Ouvre **PowerShell**, puis va dans le dossier du projet :

   ```powershell
   cd "$HOME\Documents\HolidaysApp-pour-Claude-Code"
   ```

3. Lance l'export :

   ```powershell
   node supabase/outils/sauvegarde.mjs exporter
   ```

4. Réponds aux questions :
   - **Adresse de la base** : dans Supabase, projet `HolidaysApp-PRD`, bouton « Connect » en haut, puis « Session
     pooler ». Copie la ligne qui commence par `postgresql://`. **Laisse `[YOUR-PASSWORD]` tel quel.** L'outil doit
     répondre « Projet : PRODUCTION ».
   - **Mot de passe de la base**, puis **phrase secrète**, deux fois. Rien ne s'affiche pendant que tu tapes : c'est
     normal.
5. Attends **« EXPORT RÉUSSI »**. Le fichier est dans `Sauvegardes-Zahrati`, dans ton dossier personnel. Sans ce message,
   il n'y a pas de sauvegarde : relance la commande.

L'outil lit la base sans rien y changer. Tu peux l'arrêter avec Ctrl + C : il ne laisse pas de fichier à moitié fait.

## 3. Vérifier (juste après)

```powershell
node supabase/outils/sauvegarde.mjs verifier
```

Tape ta phrase secrète. L'outil ouvre le dernier fichier, remonte toute la base dans une base jetable sur ton
ordinateur, sans réseau, et compare chaque table. Tu dois lire **« VÉRIFICATION RÉUSSIE »**.

Ensuite, appuie sur **Entrée** pour effacer cette base jetable : elle contient de vraies données d'enfants. Si tu l'as
gardée, efface-la avec cette commande. Éteindre Docker Desktop ou l'ordinateur efface aussi ses données.

```powershell
node supabase/outils/sauvegarde.mjs effacer
```

Cette commande n'efface que la base jetable : ni les fichiers, ni la base en ligne.

## 4. Supprimer les vieux exports

La politique promet aux parents que les données sont effacées « sous un mois au plus » après un retrait. Un vieil export
contient encore ces données. **Durée de garde proposée : 14 jours.** À chaque export, l'outil écrit « À SUPPRIMER » devant
les fichiers trop vieux. Il ne supprime rien : c'est à toi de le faire, avec **Maj + Suppr** (sans passer par la
corbeille), partout où tu les as copiés. Pour revoir la liste :

```powershell
node supabase/outils/sauvegarde.mjs liste
```

Le calcul, dans le pire des cas : 7 jours pour effacer en ligne après la demande (tu regardes chaque semaine), 14 jours de
garde, 7 jours jusqu'à l'export suivant. Total : 28 jours. Il ne tient que si tu fais les deux **chaque semaine**.

Avec l'effacement automatique (migration 16, une fois activée), la base efface entre 7 et 8 jours après la demande : le
pire des cas devient 29 jours. C'est un jour de trop pour une demande faite en février : ce mois-là, supprime les exports
au bout de 13 jours.

Si tous tes exports sont trop vieux, fais-en d'abord un nouveau et vérifie-le, puis supprime les autres.

## 5. Où garder les fichiers

- Dans `Sauvegardes-Zahrati`. Ce dossier ne doit pas être copié en ligne par OneDrive, Google Drive ou un autre service :
  un fichier supprimé chez toi pourrait y rester. L'outil te prévient s'il en reconnaît un.
- Une copie sur une clé USB gardée chez toi aide si l'ordinateur tombe en panne. La règle des 14 jours vaut aussi pour
  elle.
- Jamais dans le dossier du projet (l'outil refuse), jamais par e-mail, jamais dans une conversation.

## 6. Ce que le fichier contient, et ce qu'il ne contient pas

| Dans le fichier                                                            | Pas dans le fichier : à refaire à la main                                            |
| -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| les familles, copies, listes, plans, défis, malus, groupes, décors         | les réglages du projet : inscription fermée, envoi des e-mails, textes, adresses     |
| les comptes, avec leurs mots de passe hachés, et les sessions              | les deux fonctions, `relier-tablette` et `accepter-invitation` (elles sont au dépôt) |
| la liste des administrateurs                                               | les clés du projet : un nouveau projet a une nouvelle adresse et de nouvelles clés   |
| la structure : tables, règles d'accès, fonctions SQL, liste des migrations | les fichiers de Storage : l'application n'en a pas ; l'outil prévient s'il y en a    |

Les étoiles, les pièces et les journées vivent sur les tablettes : la « sauvegarde en texte » de l'espace parent reste
utile.

## 7. Si la production est perdue

D'abord, vérifie qu'elle l'est vraiment : un projet **en pause** se relance dans Supabase avec « Resume project ».

1. **Ne supprime rien**, ni le projet, ni les exports, même ceux marqués « À SUPPRIMER ». Ne touche pas aux tablettes :
   elles gardent toutes les données des enfants et l'application continue de marcher sans la base.
2. Vérifie ton dernier export (partie 3).
3. Ouvre une session Claude et écris : « La production est perdue, lis `docs/SAUVEGARDE-DE-LA-BASE.md`, partie 8 ».
4. Tu crées toi-même le nouveau projet Supabase, à Francfort, et son mot de passe.
5. Avant de rouvrir : **refais les effacements** demandés par des parents depuis la date de l'export. Ils sont revenus
   avec lui. N'active l'effacement automatique qu'après : le nouveau projet compte sans effacer, tant que tu ne l'actives
   pas.

L'outil ne sait pas écrire dans une base en ligne, exprès : une erreur d'adresse écraserait la production.

## 8. Pour la session Claude qui remonte un nouveau projet

Essayé le 2027-01-01 en local, avec des données inventées, dans une base neuve et avec le rôle ordinaire `postgres` (celui
d'un projet en ligne) : toutes les lignes reviennent, les mots de passe restent valables, les règles d'accès
fonctionnent. **Jamais essayé sur un vrai projet en ligne.** Chaque étape en ligne attend l'accord du propriétaire.

1. Structure : les migrations du dépôt (`supabase db push`), pas celle de l'export. Dans un projet en ligne, `auth` et
   `storage` appartiennent à Supabase.
2. Données : `ouvrirExport` (`supabase/outils/sauvegarde/base.mjs`) rend une archive `pg_dump -Fc`. Avec
   `pg_restore --data-only -L <liste>`, ne prendre que les tables qui ont des lignes dans l'inventaire, sans
   `auth.schema_migrations`, `storage.migrations` ni `supabase_migrations.schema_migrations` : `postgres` n'a pas le droit
   d'écrire dans certaines tables vides de `storage`.
3. Passer le SQL obtenu par `psql --single-transaction`, précédé de `set session_replication_role = replica;`. Sans cette
   ligne, les déclencheurs changent les dates des copies. Elle est refusée comme option de connexion : il faut la
   commande `SET`. Rien en clair sur le disque.
4. Comparer le nombre de lignes, table par table, avec l'inventaire.
5. L'effacement automatique n'est pas dans l'export, exprès : la base jetable n'efface rien, et la migration 16 recrée la
   tâche en mode « blanc ». Vérifier `select private.mode_effacement();` avant de charger les données : `blanc`.
6. Refaire ce que la partie 6 dit absent, mettre la nouvelle adresse et la nouvelle clé dans
   `src/sync/supabase/projets.js`, publier. Les tablettes et les téléphones devront sans doute se relier de nouveau : à
   essayer.

Changer l'outil : `node supabase/outils/sauvegarde/essai.mjs` refait tout le parcours, pannes comprises, sur une base
locale vide. La CI le lance aussi.
