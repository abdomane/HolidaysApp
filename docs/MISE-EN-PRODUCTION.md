# Mise en production du suivi à distance

Liste des étapes pour ouvrir la livraison 1 : le parent **voit** le programme de ses enfants depuis son téléphone.
Écrite le 2026-12-23. **Étapes 1 à 5 faites le même jour** ; la suivante est l'étape 6. Aucune adresse, aucun mot de passe ici.

**Qui fait quoi** : 🧑 le propriétaire, 🤖 Claude. Chaque étape 🤖 en ligne attend un « oui » du propriétaire pour
elle seule. Claude ne demande et ne reçoit jamais un mot de passe.

## Où on en est

**Au 2027-01-01.** Le dépôt contient 19 migrations. D'après les notes du projet (relève du 2026-12-29), **les 15
premières sont en production** ; les 16 à 19 ne sont pas en production, et la version du 2026-12-28 (PR 92) est publiée sur `https://zahrati.app/`. Ce n'est pas contrôlé
dans Supabase : les cases plus bas restent vides tant que le propriétaire ou Claude ne l'a pas vu dans chaque projet
(« Database » > « Migrations »). Une migration installée ne veut pas dire que son essai est fait.

|                           | Test (`HolidaysApp-TST`)          | Production (`HolidaysApp-PRD`) |
| ------------------------- | --------------------------------- | ------------------------------ |
| Inscription publique      | fermée                            | fermée                         |
| Tables et règles d'accès  | 1 à 14 ; la 15 est à contrôler    | 1 à 15, à contrôler            |
| Fonction de liaison       | installée                         | installée                      |
| Compte parent et famille  | un compte d'essai                 | compte du propriétaire         |
| Écrans dans l'application | visibles sur l'ordinateur de dév. | publiés et visibles            |
| Essai complet             | 19 contrôles sur 19 (2026-12-23)  | à faire, étapes 5 et 6         |

**Migrations 6 à 10**, installées sur le projet de test, puis en production le 2026-12-25 avec l'accord du
propriétaire, avant la fusion de la PR 71 dans `main` :

| Migration                                | Ce qu'elle permet                                             |
| ---------------------------------------- | ------------------------------------------------------------- |
| `20261223000006_demandes_recompense.sql` | répondre aux demandes de récompense depuis le téléphone       |
| `20261224000007_reglages.sql`            | modifier les listes et les malus depuis le téléphone          |
| `20261224000008_effacer_enfant.sql`      | effacer les données en ligne d'un enfant                      |
| `20261224000009_plans.sql`               | modifier les plans de vacances depuis le téléphone            |
| `20261225000010_coefficient.sql`         | habitude à 0 pièce, coefficient des malus depuis le téléphone |

Contrôle après l'installation : la simulation n'annonce plus rien, et sans compte, `reglages`, `copies`, `demandes` et
`effacer_enfant` sont refusés. Le propriétaire a jugé l'essai bon sur la version d'essai le même jour.

- [ ] 🧑 Sur les vraies tablettes, après « Recharger » : comparer les étoiles et les pièces, régler le coefficient des
      malus (0 au départ : les étoiles retirées reviennent), et modifier une récompense depuis le téléphone.

Pour une prochaine migration : le projet de test avant la fusion dans `dev`, la production avant la fusion dans `main`,
avec un « oui » pour chaque projet.

**Migrations 11 et 12 (grande famille, défis et malus par Supabase)**, ensemble, après la 10, avec un « oui » pour chaque
projet. Sans elles, les tablettes reliées affichent « Pas de connexion » pour les défis, et le téléphone cache
« Grande famille ». La nouvelle version redemande l'accord des parents (texte `2027-01-b`).

- [x] 🤖 `20261226000011_grandes_familles.sql` et `20261226000012_defis_malus.sql` sur le projet de test (2026-12-26).
- [ ] 🧑 Essayer avec deux adresses et deux tablettes : un défi dans la famille, un code, une demande, un accord, un défi
      entre les deux familles, puis « Quitter la grande famille ».
- [ ] 🤖 Les mêmes migrations en production, avant la fusion dans `main`.

**Migration 13 et fonction `accepter-invitation` (inviter un parent, mot de passe oublié)**, après la 12, avec un « oui »
pour chaque projet. Sans la migration, la carte « Inviter un parent » reste cachée. Sans la fonction ou sans envoi
d'e-mails, « J'ai un code » et « Mot de passe oublié » répondent par une erreur.

1. [x] 🧑 Créer le compte Gmail de l'application, avec un mot de passe d'application. Régler l'envoi (SMTP) dans Supabase,
       projet de test (2026-12-26 : une invitation est arrivée, dans les indésirables). Textes des e-mails :
       [MODELES-EMAIL.md](MODELES-EMAIL.md). **Depuis le 2027-01-02, Resend envoie les e-mails**, en test et en production,
       expéditeur `hello@zahrati.app` ; c'est aussi l'adresse de
       contact. Son transfert vers Gmail, dans Cloudflare, est fait : réception confirmée le 2027-01-02. Ni mot de passe ni clé d'envoi dans le dépôt ou
       dans une conversation.
2. [ ] 🧑 Dans « Authentication » > « URL Configuration », autoriser seulement l'adresse de la version concernée :
       `https://dev.holidaysapp-dev.pages.dev/` (test) ou `https://zahrati.app/` (production).
3. [x] 🤖 `20261226000013_invitations_parents.sql`, puis la fonction `accepter-invitation`, sur le projet de test
       (2026-12-26). Comme
       `relier-tablette`, elle s'appelle sans session (`--no-verify-jwt`) : c'est le code qui protège.
4. [ ] 🧑 Sur le projet de test, **avant d'activer « Mot de passe oublié » en production** : inviter une vraie adresse avec
       l'inscription publique fermée, ouvrir le lien, attendre le « oui », puis demander un nouveau mot de passe.
5. [ ] 🧑 Vérifier avec chaque parent l'adresse d'un compte créé à la main : le lien part à cette adresse.
6. [ ] 🤖 Les mêmes installations en production, avant la fusion dans `main`.

**Migration 14 (supprimer son compte, retirer un parent)**, après la 13, avec un « oui » pour chaque projet. Sans elle, les
deux gestes restent cachés et le reste marche. Aucune fonction du serveur à installer.

- [x] 🤖 `20261226000014_supprimer_compte.sql` sur le projet de test (2026-12-26).
- [ ] 🧑 Sur le projet de test, avec des comptes d'essai **seulement** : retirer un parent, puis supprimer un compte de
      parent et un compte de propriétaire. Les données en ligne de sa famille partent pour toujours.
- [ ] 🤖 La même migration en production, avant la fusion dans `main`.

**Migration 15 (plusieurs groupes, défis créés sur le téléphone)**, après la 14, avec un « oui » pour chaque projet. À
installer **au moment de la publication** : l'ancienne application ne connaît pas les nouvelles fonctions (ses écrans de
la grande famille se cachent), et la nouvelle cache les groupes et les défis sans elle. Les partages et les défis en
cours sont repris.

- [ ] 🤖 `20261228000015_plusieurs_groupes.sql` sur le projet de test, à la fusion dans `dev`.
- [ ] 🧑 Avec des comptes d'essai : deux groupes, un défi dans chacun, et vérifier qu'aucun ne voit l'autre.
- [ ] 🤖 La même migration en production, à la fusion dans `main`.

**Migration 16 (effacement automatique)**, après la publication de la bascule, avec un « oui » pour chaque projet.
Installée, elle **compte sans effacer**, chaque nuit à 3 h 17 (heure universelle). Elle n'efface qu'une fois activée.
Étude : [conception-effacement.md](securite/conception-effacement.md).

Ce qu'elle efface : les données en ligne d'une famille 7 jours après son retrait d'accord (restent la famille, avec ses
dates, et le compte du parent), les réponses traitées depuis 30 jours ou jamais reçues 30 jours après leur date limite,
les comptes jamais confirmés après 7 jours, les codes périmés. Ce qu'elle n'efface jamais : une famille active, une
tablette d'une autre famille, un compte confirmé, un administrateur. Rien sur les tablettes ne change.

Les commandes se tapent dans Supabase, « SQL Editor ». D'abord tout sur le projet de **test**, puis en production :

1. [ ] 🧑 Faire un export et le vérifier : [SAUVEGARDE-DE-LA-BASE.md](SAUVEGARDE-DE-LA-BASE.md), parties 2 et 3. Après un
       effacement, c'est le seul retour possible.
2. [ ] 🤖 Installer `20270101000016_effacement_auto.sql`. Si l'installation s'arrête sur `pg_cron`, ne rien forcer :
       rien n'est installé, et l'étude est à revoir.
3. [ ] 🧑 Lancer un passage à blanc, puis lire le résultat :

   ```sql
   select private.effacer_chaque_jour();
   select type, etat, a_blanc, familles, lignes, erreur from private.effacements order by id desc limit 5;
   ```

   Chaque ligne doit dire `ok` et `a_blanc` = `true`. Une ligne `bloque` : trop de familles ou de comptes à la fois.

4. [ ] 🧑 Regarder qui serait effacé, **une requête à la fois** (l'éditeur ne montre que la dernière). Le résultat montre des adresses : ne le copie ni dans une conversation, ni dans le
       dépôt. **Un doute sur une ligne : n'active pas.**

   ```sql
   select id, retrait_demande_le from public.familles where id in (select private.familles_a_effacer());
   ```

   ```sql
   select u.email, u.created_at from auth.users u join private.comptes_a_effacer() c on c.compte = u.id;
   ```

5. [ ] 🧑 Laisser passer deux nuits. La deuxième commande de l'étape 3 doit montrer un passage par nuit. La page
       `admin/`, bouton « Effacement des données », montre la même chose, une fois publiée.
6. [ ] 🧑 Production seulement : allumer et essayer le veilleur (ci-dessous), **avant** d'activer.
7. [ ] 🧑 Activer : `select private.regler_effacement('actif');` répond `actif`. Le premier effacement a lieu la nuit
       suivante. Le lendemain, relire le journal : `a_blanc` = `false`.

**Tout arrêter**, à tout moment : `select private.regler_effacement('arret');` répond `arret`. Revenir au comptage seul :
`'blanc'`. Savoir où on en est : `select private.mode_effacement();`. Ce qui est déjà effacé ne revient pas.

**Si une ligne dit `bloque`** : refaire l'étape 4. Si tout est normal, lancer une seule fois avec un seuil plus haut, par
exemple `select private.effacer_chaque_jour(false, p_max_familles => 4);`. **Si elle dit `erreur`** : rien de ce type n'a
été effacé ; donner à Claude le contenu de la colonne `erreur`, qui ne contient aucune donnée de famille.

**Le veilleur** ([tâche GitHub](../.github/workflows/veilleur-effacement.yml)) demande chaque matin à la production si
tout va bien. Il reste éteint tant que tu ne l'allumes pas : sans la migration 16, il se tromperait chaque jour.

1. [ ] 🧑 GitHub, le dépôt > « Settings » > « Secrets and variables » > « Actions » > onglet « Variables » > « New repository
       variable ». Nom : `VEILLEUR_EFFACEMENT`. Valeur : `oui`.
2. [ ] 🧑 Essayer l'alerte. Supabase, production : `select private.regler_effacement('arret');`. GitHub > « Actions » >
       « Veilleur de l'effacement » > « Run workflow » : la tâche devient rouge, avec le mot `alerte`, et un e-mail
       arrive. Sinon : GitHub, ton profil > « Settings » > « Notifications » > « Actions » > « Email ».
3. [ ] 🧑 Remettre : `select private.regler_effacement('blanc');`, puis « Run workflow ». La tâche devient verte : `ok`.
       Si elle reste rouge, l'écran « Effacement des données » dit pourquoi.

| Ce que le veilleur écrit | Quand                                                                                                                         |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------------- |
| `ok`, pas d'e-mail       | mode `actif` ou `blanc`, un passage cette nuit, sans erreur, et personne n'attend depuis trop longtemps                       |
| `alerte`                 | mode `arret` ; aucun passage depuis 26 heures ; erreur ou blocage ; une famille en retard d'un jour, **même en mode `blanc`** |
| `silence`                | la base ne répond pas : projet en pause, panne, ou migration 16 absente                                                       |

Après `alerte`, ouvre l'écran « Effacement des données ». Après `silence`, regarde d'abord si le projet Supabase est en
pause. Pour éteindre le veilleur, mets la variable à `non`. Tant qu'il est éteint, relis le journal une fois par semaine,
avec l'export. GitHub éteint aussi une tâche planifiée après 60 jours sans activité dans le dépôt : ouvre l'écran de temps
en temps.

**Migration 17 (rapports techniques)**, après la 16, avec un « oui » pour chaque projet. Sans elle, l'application se tait :
rien ne s'affiche, et elle ne réessaie que le lendemain. Étude : [conception-erreurs.md](securite/conception-erreurs.md).

1. [ ] 🤖 Installer `20270101000017_erreurs.sql` sur le projet de **test**.
2. [ ] 🧑 Supabase, « SQL Editor » : `select public.signaler_erreur('0000000', 'jardin', 'Error', '1:1');`, puis
       `select * from private.erreurs;`. Une ligne doit s'afficher.
3. [ ] 🧑 Page `admin/` de la version d'essai, « Erreurs techniques » : la même erreur, une fois. Elle s'effacera seule.
4. [ ] 🧑 Le lendemain : `select status, start_time from cron.job_run_details order by start_time desc limit 5;`. Un passage
       à 3 h 37 doit dire `succeeded`.
5. [ ] 🧑 Relire en arabe la partie « Les rapports techniques » de la politique et les deux messages du réglage. Le
       reste est relu, et `VERSION_ACCORD` ne change pas (étude, partie 7).
6. [ ] 🤖 Installer en production, **avant** de publier la version qui envoie les rapports. 🧑 Puis l'étape 4.
7. [ ] 🧑 Allumer l'alerte : GitHub, variable `VEILLEUR_ERREURS`, valeur `oui` (même endroit que `VEILLEUR_EFFACEMENT`,
       ci-dessus). Puis « Actions » > « Veilleur des erreurs de l'application » > « Run workflow » : vert, avec `ok`.

| Ce que ce veilleur écrit | Quand                                                                                          |
| ------------------------ | ---------------------------------------------------------------------------------------------- |
| `ok`, pas d'e-mail       | aucune erreur nouvelle hier                                                                    |
| `alerte`                 | une erreur est apparue hier pour la première fois dans sa version ; ou le ménage ne passe plus |
| `silence`                | la base ne répond pas : projet en pause, panne, ou migration 17 absente                        |

Après `alerte`, ouvre « Erreurs techniques », et donne à Claude la version et l'endroit du code.

**Migration 18 (connexion en deux étapes de la page `admin/`)**, après la 17, avec un « oui » pour chaque projet. Elle
reprend deux fonctions des migrations 16 et 17 : sans elles, elle s'arrête et ne change rien. Ce qu'elle protège, et le
choix du compte : [DECORS.md](DECORS.md), « Connexion en deux étapes ».

**Ici, la page passe avant la base.** La nouvelle page marche avec ou sans la migration ; l'ancienne ne marche plus après.
D'abord tout sur le projet de **test**, puis en production :

1. [ ] 🤖 Vérifier que les migrations 16 et 17 sont installées.
2. [ ] 🧑 Créer le compte à part de la page et lui donner le droit : [DECORS.md](DECORS.md), « Un compte à part pour la page ».
3. [ ] 🧑 Supabase, « Authentication », réglages « Multi-Factor » : « TOTP » est activé (c'est le cas par défaut).
4. [ ] 🤖 Publier la page : fusion dans `dev` (test), ou dans `main` (production).
5. [ ] 🧑 **Aussitôt** : ouvrir la page, enregistrer les deux appareils, et vérifier que la liste n'en montre pas d'autre.
6. [ ] 🧑 Se déconnecter, puis entrer une fois avec chaque appareil.
7. [ ] 🧑 Retirer le droit à l'ancien compte. « Inviter une nouvelle famille » quitte alors ton téléphone.
8. [ ] 🤖 Installer `20270101000018_deux_etapes.sql`.
9. [ ] 🧑 Rouvrir la page : les décors, « Effacement des données » et « Erreurs techniques » s'ouvrent.
10. [ ] 🧑 Sur le téléphone du parent : la famille s'ouvre sans code.

**Si la migration est installée trop tôt** : rien n'est perdu et personne n'est enfermé dehors. L'ancienne page montre des
décors vides et refuse d'enregistrer ; les tablettes gardent leurs décors. Il suffit de publier la nouvelle page, puis de
reprendre à l'étape 5 : enregistrer un appareil ne dépend pas de la migration.

**Revenir en arrière** : « SQL Editor ». Le mot de passe seul suffit alors de nouveau pour la base.

```sql
create or replace function private.administrateur_confirme() returns boolean
language sql stable security definer set search_path = '' as $$ select private.est_administrateur() $$;
```

**Migration 19 (inviter une famille depuis la page `admin/`)**, après la 18, avec un « oui » pour chaque projet. Étude :
[conception-inviter-famille.md](securite/conception-inviter-famille.md). D'abord tout sur le projet de **test** :

1. [ ] 🤖 Vérifier que les migrations 16, 17 et 18 sont installées, et que tes deux appareils sont enregistrés sur la page.
2. [ ] 🤖 Installer `20270102000019_inviter_famille.sql`. « Inviter une nouvelle famille » disparaît du téléphone.
3. [ ] 🤖 Installer la fonction `inviter-famille` (`--no-verify-jwt`, comme les deux autres : la base contrôle la session).
4. [ ] 🤖 Publier l'application : fusion dans `dev` (test), ou dans `main` (production).
5. [ ] 🧑 Page `admin/`, « Inviter une famille » : inviter une adresse à toi **qui n'a pas de compte**. Ouvrir le lien, choisir
       le mot de passe, donner l'accord, ajouter un enfant inventé. L'adresse quitte la liste d'attente.
6. [ ] 🧑 Inviter une autre adresse, puis « Annuler » : son lien ne marche plus.
7. [ ] 🧑 En production, **avant la première vraie famille** : l'effacement automatique (migration 16) est actif.

**Le lien direct des e-mails.** L'application d'abord, les modèles ensuite, pour chaque projet :

1. [ ] 🤖 Publier l'application qui sait lire le nouveau lien. Les anciens liens continuent de marcher.
2. [ ] 🧑 Attendre quelques jours en production : un téléphone qui garde l'ancienne version ignore le nouveau lien. Si cela
       arrive, recharger l'application, puis rouvrir le lien : il n'a pas été utilisé.
3. [ ] 🧑 Valider les textes arabes, puis coller les deux modèles de [MODELES-EMAIL.md](MODELES-EMAIL.md).
4. [ ] 🧑 Vérifier « URL Configuration » : « Site URL » et l'adresse autorisée sont celles de l'application.
5. [ ] 🧑 Essayer « Mot de passe oublié » et une invitation, vers Gmail et vers Hotmail. Le lien commence par l'adresse de
       l'application, pas par `supabase.co`.
6. [x] Durée des liens : **1 heure** (décision du propriétaire, 2027-01-02). Ne pas toucher à « Email OTP Expiration », qui vaut
       `3600` : le même réglage fixe l'invitation et « Mot de passe oublié ».

**Revenir en arrière** : dans les modèles, remettre `{{ .ConfirmationURL }}`. L'application lit les deux liens.

**Migrations 20 et 21 (accord, actions au même moment)**, après la 19, avec un « oui » pour chaque projet. La base passe
**avant** l'application. La 20 : l'accord le plus récent reste celui de la famille, même si un téléphone garde l'ancienne
application. La 21 : un envoi de la tablette et une décision du parent se font l'un après l'autre.

Si la même publication apporte aussi la page de la migration 18, l'ordre de la 18 commande : 16, 17, publier, enregistrer les
appareils, puis 18, 19, 20 et 21 le même jour. La nouvelle application marche sans la 20 ni la 21, mais leurs protections
manquent jusque-là.

1. [ ] 🤖 Installer `20270102000020_accord_recent.sql`, puis `20270102000021_actions_ordonnees.sql`, sur le projet de **test**.
2. [ ] 🤖 Publier l'application aussitôt (fusion dans `dev`). Entre les deux, un téléphone qui a déjà l'accord `2027-01-e` ne
       peut pas demander le retrait : il affiche « Le service a un problème ».
3. [ ] 🧑 Avec une famille d'essai : envoyer, effacer un enfant, demander le retrait, redonner l'accord, relier.
4. [ ] 🤖 La même chose en production. Là, aucun accord `2027-01-e` n'existe encore : rien n'est gêné entre les deux.

**Passer à zahrati.app** ([ADR 0006](adr/0006-zahrati-app.md)), après les migrations 11 à 14 (la 15 est venue ensuite,
avec la publication du 2026-12-28). L'adresse répond : contrôlé le 2026-12-31. Les autres étapes sont à confirmer :

1. [ ] 🤖 Redéployer `relier-tablette` et installer `accepter-invitation` en production : elles contiennent l'adresse.
2. [ ] 🧑 Supabase, projet de production : « Site URL » et adresse autorisée `https://zahrati.app/`, envoi des e-mails, modèles.
3. [ ] 🤖 Fusionner dans `main`. La première fois, la publication crée le projet Cloudflare `zahrati`, puis s'arrête en
       erreur : le domaine n'est pas encore relié. L'ancienne adresse n'a pas changé.
4. [ ] 🧑 Cloudflare : projet `zahrati` > « Custom domains » > ajouter `zahrati.app`.
5. [ ] 🤖 Relancer la publication : elle vérifie `zahrati.app`, puis met à jour l'ancienne adresse.
6. [ ] 🧑 Essayer avec un enfant inventé, puis déménager une vraie tablette, puis les autres.

## Quand le faire

Le contrôle final est la décision du **25 janvier 2027**. Le gel des publications commence le 8 février.

**Conseil : faire les étapes 2 à 6 avant le 3 janvier**, fin des vacances. Les enfants se servent de l'application
tous les jours, donc l'essai est réel, et il reste trois semaines pour corriger. Sinon, la semaine du 11 janvier
convient encore.

**Faire les étapes 2 à 5 dans la même journée, si possible.** Supabase met en pause un projet gratuit après 7 jours
de faible activité : une base préparée puis laissée vide risque de s'arrêter (voir « Si quelque chose ne va pas »).

## Étape 0 : avant de commencer

- [x] 🧑 Relire le texte de l'accord (`src/ui/views/accord.js`), surtout l'autorité parentale. Validé le 2026-12-23.
- [x] 🧑 Relire les lignes arabes de [traductions-a-relire.md](traductions-a-relire.md). Validées le 2026-12-23.
- [x] 🧑 Activer la double authentification sur GitHub et sur Supabase : ces deux comptes donnent accès à tout.
- [ ] 🧑 Dire si le téléphone du parent a déjà l'application **avec un profil d'enfant**. Le bouton « Je suis parent »
      n'apparaît qu'au premier lancement, sans profil. Sinon, utiliser un autre navigateur sur ce téléphone.
- [x] 🤖 Script qui rattache un compte à une famille **existante** : `supabase/outils/rattacher-a-la-famille.sql`
      (`rattacher-parent.sql` crée, lui, une nouvelle famille). Il sert pour l'autre parent, et si un mot de passe est
      oublié. Essayé le 2026-12-23 sur la base **locale** (données fabriquées : autre parent, propriétaire
      remplacé, sept refus). Pas encore essayé en ligne.
- [ ] 🧑 Dire si l'autre parent doit suivre dès le début.
- [x] 🤖 Préparer la PR d'ouverture de l'étape 4, sans la fusionner.

**On continue si** les deux relectures sont faites et que la CI de `main` est verte.

## Étape 1 : simuler, sans rien changer

Faite le 2026-12-23.

🤖 Depuis `main` à jour :

```powershell
npx supabase db push --dry-run --remote=bvosethvvzxayzbylsbp
```

- [x] La cible affichée est `HolidaysApp-PRD`, et l'identifiant `bvosethvvzxayzbylsbp`. L'outil écrit « production »
      à côté des **deux** projets : seuls le nom et l'identifiant comptent.
- [x] Les quatre migrations `20261222000001` à `20261223000004` sont annoncées, et rien d'autre.

## Étape 2 : la base

Faite le 2026-12-23.

🤖 Après un « oui » :

```powershell
npx supabase db push --remote=bvosethvvzxayzbylsbp
```

🧑 Contrôle, à coller dans le tableau de bord de `HolidaysApp-PRD` (« SQL Editor »). Il ne fait que lire :

```sql
select
  (select count(*) from pg_tables where schemaname = 'public') as tables,
  (select count(*) from pg_tables where schemaname = 'public' and rowsecurity) as tables_protegees,
  (select count(*) from public.familles) as familles,
  (select count(*) from auth.users) as comptes,
  has_function_privilege('authenticated', 'public.donner_accord(text)', 'execute') as parent_accord,
  has_function_privilege('anon', 'public.donner_accord(text)', 'execute') as anonyme_accord,
  has_function_privilege('anon', 'public.creer_code()', 'execute') as anonyme_code;
```

- [x] Attendu : 7 tables, 7 protégées, 0 famille, 0 compte, puis `true`, `false`, `false`.
- [x] 🧑 « Advisors » > « Security » : aucune **erreur**. Les avertissements sur `creer_code`, `donner_accord` et
      `demander_retrait` sont voulus. Celui sur les mots de passe divulgués demande l'offre payante.

**Revenir en arrière** : rien à faire. Sans compte ni écran, cette base vide ne sert à personne.

## Étape 3 : la fonction, puis le compte parent

🤖 Après un « oui » :

```powershell
npx supabase functions deploy relier-tablette --use-api --no-verify-jwt --remote=bvosethvvzxayzbylsbp
```

- [x] 🤖 Sans créer de donnée : une lecture simple répond 405, un code inventé répond 403, et seule l'adresse de
      l'application est autorisée (CORS).

🧑 Dans le tableau de bord de `HolidaysApp-PRD` :

- [x] « Authentication » : l'inscription publique est toujours fermée, et la longueur minimale du mot de passe est 12.
- [x] « Authentication » > « Users » > « Add user » > « Create new user » (pas l'invitation par e-mail : l'application
      n'a pas encore d'écran pour la recevoir) : ton adresse, un mot de passe long **différent de celui du
      test**, créé et gardé par un gestionnaire de mots de passe, confirmation automatique cochée.
- [x] « SQL Editor » : coller `supabase/outils/rattacher-parent.sql`, remplacer l'adresse **dans l'éditeur seulement**,
      lancer. Attendu : une ligne `proprietaire` datée de maintenant.

**Revenir en arrière** : supprimer le compte dans « Users ». Aucune donnée d'enfant n'existe encore.

## Étape 4 : ouvrir les écrans

Faite le 2026-12-23 (version `4dbdecd`).

La base passe toujours **avant** l'écran : sinon l'accord échoue, comme au premier essai du 2026-12-23.

🤖 Une PR courte :

- `suiviOuvert` (`src/sync/supabase/projets.js`) accepte aussi `abdomane.github.io` ;
- les tests « application publiée » vérifient désormais qu'une tablette **non reliée** n'envoie rien (depuis les décors
  réglés en ligne, elle les lit, sans rien dire de l'enfant : [DECORS.md](DECORS.md)).

- [x] 🧑 « Oui » pour la fusion, une fois la CI verte.
- [x] 🤖 Le site sert la nouvelle version, et rien ne part vers Supabase sans liaison.

**Ce qui change pour les tablettes** : après « Recharger », une carte « Suivi à distance » apparaît dans l'espace
parent, et le bouton « Je suis parent » au tout premier lancement. **Toutes** les tablettes les voient, y compris
celles des cousins, mais sans compte ni code rien n'est envoyé.

## Étape 5 : essai avec un enfant inventé

Faite le 2026-12-23. Reste à redonner l'accord, juste avant de relier la vraie tablette.

🧑 Sans toucher à une vraie tablette. Le script `essai-envoi.mjs` ne vise que le projet de test : ici, on essaie à la
main, sur un ordinateur, avec **deux fenêtres séparées** (une privée et un autre navigateur, par exemple).

- [x] Fenêtre « parent » : « Je suis parent », connexion, lecture et accord.
- [x] « Relier une tablette » : un code s'affiche, valable 10 minutes.
- [x] Fenêtre « tablette » : créer un profil inventé, puis espace parent > « Suivi à distance » : code, enfant, relier.
- [x] Cocher une mission : elle arrive chez le parent en une minute environ.
- [x] Fenêtre « parent » : « Retirer » la tablette. Dans l'autre, cocher une mission : « Envoi refusé » s'affiche, et le
      parent ne reçoit plus rien.
- [x] « Demander le retrait », puis effacer avec `supabase/outils/effacer-apres-retrait.sql` (partie 1, puis 2).
- [ ] Redonner l'accord : la famille est prête, sans donnée d'essai.

**On continue si** tout est coché. Sinon, on s'arrête : aucune donnée réelle n'est en ligne.

## Étape 6 : une vraie tablette, un seul enfant

- [ ] 🧑 Sur la tablette : espace parent, faire la **sauvegarde en texte** et la garder ailleurs.
- [ ] 🧑 Noter les étoiles, les pièces et le nombre de journées complètes.
- [ ] 🧑 « Recharger », puis relier avec un code, en cochant **un seul** enfant.
- [ ] 🧑 Comparer le téléphone et la tablette : mêmes étoiles, pièces, missions et habitudes. Le faire aussi en arabe.
- [ ] 🧑 Couper le Wi-Fi, cocher une mission, le remettre : l'envoi reprend tout seul.
- [ ] 🧑 Regarder pendant **trois jours** : la date du dernier envoi avance, et rien n'a changé pour l'enfant.
- [ ] 🧑 Relier les autres enfants. Une tablette déjà reliée doit être déliée, puis reliée avec un nouveau code.

Un enfant n'a qu'une seule tablette reliée. Les cousins attendent : il faut le compte et l'accord de **leurs** parents,
dans une famille à part, et la liste « Avant d'ouvrir des comptes hors de la famille » de la
[note RGPD](securite/rgpd-note-courte.md).

## Inviter un parent par e-mail

Pour une **nouvelle famille**, une fois la migration 19 installée : la page `admin/`, « Inviter une famille ». Ce qui suit reste
pour un compte à créer à la main.

Pas encore essayé avec un vrai e-mail. À faire **d'abord sur le projet de test**, puis en production une fois l'écran
« Choisir mon mot de passe » publié sur les tablettes.

🧑 Une seule fois par projet, « Authentication » > « URL Configuration » > « Site URL » :

- [x] `HolidaysApp-TST` : `https://dev.holidaysapp-dev.pages.dev/` (réglé le 2026-12-23)
- [ ] `HolidaysApp-PRD` : `https://zahrati.app/` (avec la barre à la fin)

C'est l'adresse que le lien ouvre. Par défaut c'est `http://localhost:3000`, d'où la page inaccessible du premier essai.

**L'envoi des e-mails.** Sans réglage, Supabase n'écrit qu'aux adresses des membres de ton équipe Supabase, et 2 e-mails
par heure au plus (chiffre du 2026-12-23), en anglais. Pour écrire à un autre parent, il faut brancher un service d'envoi (« SMTP ») :
c'est Resend depuis le 2027-01-02, expéditeur `hello@zahrati.app`. Sinon, créer son compte à la main comme à l'étape 3.

🧑 Pour chaque parent :

1. « Authentication » > « Users » > « Add user » > « Send invitation ». L'inscription publique reste fermée.
2. Le parent ouvre le lien sur **son téléphone**, dans un navigateur sans profil d'enfant, dans l'heure, et une seule fois.
   Il vérifie son adresse et choisit son mot de passe.
3. L'écran lui dit que son compte doit être rattaché à la famille : c'est normal, la base ne rattache qu'une adresse
   confirmée. « SQL Editor » : `rattacher-a-la-famille.sql` (ou `rattacher-parent.sql` pour une nouvelle famille).
4. Il se connecte avec son mot de passe.

« Ce lien n'est plus valable » alors qu'il vient d'arriver : avec l'ancien modèle, certaines messageries ouvrent les liens
toutes seules pour les contrôler, ce qui l'utilise. Le nouveau modèle (« Le lien direct des e-mails ») l'évite. En attendant :
« Recevoir un nouveau lien ».

## Étape 7 : la décision du 25 janvier

**Oui** si, pendant au moins une semaine : aucune étoile ni pièce n'a changé à tort, le téléphone montre la même chose
que la tablette, et aucun envoi n'est resté bloqué plus d'une journée sans raison connue.
**Non** sinon : on referme l'écran, et l'application continue comme avant.

## Si quelque chose ne va pas

| Problème                             | Que faire                                                                                                                                                                                                                                                                                                                            |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Arrêter l'envoi tout de suite**    | 🧑 téléphone : « Retirer » la tablette, ou « Demander le retrait » pour toutes                                                                                                                                                                                                                                                       |
| Refermer les écrans                  | 🤖 annuler la PR de l'étape 4, publier ; effectif sur une tablette **après** « Recharger »                                                                                                                                                                                                                                           |
| « Envoi refusé », sans l'avoir voulu | la délier, puis la relier avec un nouveau code                                                                                                                                                                                                                                                                                       |
| Plus rien n'arrive, partout          | 🧑 tableau de bord : projet en pause ? « Resume project » ; les tablettes renvoient ensuite                                                                                                                                                                                                                                          |
| Mot de passe oublié                  | 🧑 « Users » > le compte > « Send password recovery » : le lien reçu ouvre « Choisir mon mot de passe » (voir « Inviter un parent par e-mail »). Si aucun e-mail n'arrive : créer un compte avec une **autre** adresse, le rattacher avec `rattacher-a-la-famille.sql`, **puis** supprimer l'ancien (la base refuse l'ordre inverse) |
| Téléphone perdu                      | 🧑 fermer les sessions du compte (« SQL Editor », table `auth.sessions`) ; l'accès peut durer encore une heure. **Pas encore essayé** : 🤖 à préparer et essayer sur le test                                                                                                                                                         |
| Base perdue                          | [SAUVEGARDE-DE-LA-BASE.md](SAUVEGARDE-DE-LA-BASE.md), partie 7. Sans export : étapes 1 à 3, puis relier les tablettes                                                                                                                                                                                                                |

**La tablette reste la source.** La copie en ligne ne sait pas la restaurer : garder la sauvegarde en texte. L'offre
gratuite n'a pas de sauvegarde automatique. Un export chiffré se fait chaque semaine :
[guide](SAUVEGARDE-DE-LA-BASE.md).

## Pas encore prêt, et accepté pour la famille seulement

- L'effacement automatique après 24 mois. La suppression du compte par le parent est codée (migration 14), pas essayée.
- L'effacement après une demande de retrait se fait à la main tant que la migration 16 n'est pas installée et activée : à
  regarder souvent, le délai légal est d'un mois.
- Aucun e-mail n'est envoyé : personne n'est prévenu d'une demande de retrait.
