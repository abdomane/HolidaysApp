# Design du mode parent (téléphone) : note des choix

Maquettes à 390 px en français et en arabe (de droite à gauche), plus une à 1024 px. Rien n'est codé, rien n'est modifié
dans le dépôt. Les maquettes réutilisent les couleurs, la police, les cartes en relief et la bande framboise de l'application ;
les dessins sont des émojis de remplacement (le code utilisera `ill()`).

## 1. L'architecture : trois niveaux

1. **Accueil famille** : une carte par enfant (prénom, étoiles, pièces). L'enfant qui attend une réponse passe en tête, avec
   une pastille « Attend votre réponse · N ». Sous les cartes : « Tablettes et compte » (relier, retirer, mot de passe),
   et la phrase « Ajouter un enfant et les sauvegardes : sur la tablette. »
2. **Menu d'un enfant** : chiffres, état de la tablette, **réponses en attente en haut** (on répond sans descendre), puis
   trois groupes : _Réglages de l'enfant_ (Récompenses, Habitudes, Bonnes actions), _Suivi_ (Aujourd'hui : la vue actuelle
   de l'enfant, inchangée), _Bientôt_ (Plans et programme, Malus et défis, Bilan : places réservées, grisées, non cliquables).
3. **Une rubrique** : demande en tête, catalogue dessous, bouton « Ajouter » collé en bas ; modifier = feuille qui monte du bas.

Navigation : retour en haut à gauche (à droite en arabe, la flèche se retourne), pas de barre du bas dans le mode parent
(la barre des enfants reste cachée, comme aujourd'hui). Toutes les zones à toucher font au moins 48 px (lignes 64 px,
boutons 52 à 56 px, boutons ± 52 px).

Sur tablette (≥ 1024 px) : enfants et rubriques à gauche, contenu à droite, demande et catalogue côte à côte.

## 2. Lot 1 : répondre à une demande de récompense

Demande → **Accorder** (confirmation : « 12 étoiles sont déjà réservées ») ou **Refuser** (sans confirmation, comme pour les
habitudes) → « Accordée, en attente de la tablette » + **Annuler** → quand la tablette a appliqué : une trace
« Accordée le… ». Même mécanique que les habitudes et les conversions d'aujourd'hui. Aucune règle d'étoiles ne change.

## 3. Lots 2 et 3 : modifier les listes

Une feuille, la même pour les trois listes : nom français, nom arabe, prix (étoiles, 1 à 200) ou pièces (1 à 20), dessin,
Enregistrer, Supprimer (toujours avec confirmation). Compteurs visibles : « 6 sur 30 », « 4 sur 8 », « 3 sur 12 ».
Rappel sous le formulaire : les demandes et habitudes déjà faites gardent leur nom et leur valeur.
Le champ arabe est de droite à gauche même quand l'écran est en français.

## 4. Les états (maquettes a à h)

|     | État                             | Choix de design                                                                                                             |
| --- | -------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| a   | Liste vide                       | hibou, une phrase, bouton « Ajouter »                                                                                       |
| b   | Chargement                       | quatre lignes grises, jamais d'écran blanc                                                                                  |
| c   | Hors ligne ou échec              | bandeau orangé « Pas de connexion. Rien n'a été modifié. » + Réessayer ; liste grisée ; « dernière lecture il y a 12 min »  |
| d   | Modifié depuis un autre appareil | bandeau jaune dans la feuille, la version actuelle remplace les champs, le champ changé est entouré                         |
| e   | Modifié sur la tablette          | étiquette bleue sous le nom : « Modifié sur la tablette, le 23 déc. »                                                       |
| f   | Rechargez la tablette            | bandeau jaune en haut du menu, les trois rubriques modifiables sont grisées avec un cadenas ; « Aujourd'hui » reste lisible |
| g   | Pas envoyé : liste pleine        | bandeau + étiquette orange sur la ligne concernée, « 8 sur 8 »                                                              |
| h   | Conflit, côté tablette           | carte jaune dans l'espace parent de la tablette : « a changé en ligne… sa version est gardée », bouton « Compris »          |

Les couleurs d'état : vert = tout va bien, jaune = à voir, orangé = échec, bleu = information. Aucun état ne tient à la couleur
seule : chacun a un texte.

## 5. Textes arabes neufs, à faire relire par un arabophone

Dans le code, chacun sera une paire `L('français', 'arabe')` ; les nombres passent par `N` et `pl`.
Accords : « مكافأة » est féminin (مقبولة، مرفوضة), « عادة » féminin, « عمل » masculin.

| Français                                                                                                      | Arabe proposé                                                       |
| ------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| Vos enfants                                                                                                   | أطفالكم                                                             |
| À jour · il y a 2 min                                                                                         | محدَّث · قبل دقيقتين                                                  |
| Attend votre réponse (existant)                                                                               | بانتظار ردّكم                                                        |
| Tablettes et compte                                                                                           | اللوحات والحساب                                                     |
| Relier, retirer, mot de passe                                                                                 | ربط وإزالة وكلمة المرور                                             |
| Ajouter un enfant et les sauvegardes : sur la tablette.                                                       | إضافة طفل والنسخ الاحتياطية: على اللوحة.                            |
| Réglages de l'enfant                                                                                          | إعدادات الطفل                                                       |
| Suivi                                                                                                         | المتابعة                                                            |
| Bientôt                                                                                                       | قريبًا                                                               |
| Aujourd'hui                                                                                                   | اليوم                                                               |
| Missions, habitudes, plan en cours                                                                            | المهام والعادات والخطة الحالية                                      |
| Bonnes actions (existant : « الأعمال الطيبة »)                                                                | الأعمال الطيبة                                                      |
| Le catalogue                                                                                                  | القائمة                                                             |
| 6 sur 30                                                                                                      | 6 من 30                                                             |
| Ajouter une récompense / habitude / bonne action                                                              | إضافة مكافأة / عادة / عمل طيب                                       |
| Modifier la récompense / l'habitude                                                                           | تعديل المكافأة / العادة                                             |
| Nom en français / Nom en arabe                                                                                | الاسم بالفرنسية / الاسم بالعربية                                    |
| Prix en étoiles                                                                                               | السعر بالنجوم                                                       |
| Pièces d'or par validation                                                                                    | العملات الذهبية لكل تأكيد                                           |
| Dessin                                                                                                        | الرسم                                                               |
| Enregistrer / Supprimer                                                                                       | حفظ / حذف                                                           |
| Les demandes déjà faites gardent leur nom et leur prix.                                                       | الطلبات السابقة تحتفظ باسمها وسعرها.                                |
| Les habitudes déjà validées gardent leur valeur.                                                              | العادات المؤكَّدة سابقًا تحتفظ بقيمتها.                                |
| Accorder « … » ?                                                                                              | قبول «…»؟                                                           |
| 12 étoiles sont déjà réservées pour cette demande. La tablette les retirera quand elle recevra votre réponse. | 12 نجمة محجوزة لهذا الطلب. ستخصمها اللوحة عند وصول ردّكم.            |
| Accordée / Refusée, en attente de la tablette                                                                 | مقبولة / مرفوضة، بانتظار اللوحة                                     |
| Réponse envoyée                                                                                               | تم إرسال الردّ                                                       |
| Accordée le 23 déc.                                                                                           | مقبولة بتاريخ 23 ديسمبر                                             |
| La tablette a appliqué votre réponse.                                                                         | طبّقت اللوحة ردّكم.                                                   |
| Supprimer « … » ?                                                                                             | حذف «…»؟                                                            |
| Elle disparaît de la tablette et de ce téléphone. Les pièces déjà gagnées sont gardées.                       | ستختفي من اللوحة ومن هذا الهاتف. العملات المكتسبة تبقى.             |
| Aucune récompense pour l'instant                                                                              | لا توجد مكافآت بعد                                                  |
| Ajoutez-en une : votre enfant pourra la demander avec ses étoiles.                                            | أضيفوا واحدة: يستطيع طفلكم طلبها بنجومه.                            |
| Chargement…                                                                                                   | جارٍ التحميل…                                                        |
| Pas de connexion                                                                                              | لا يوجد اتصال                                                       |
| Rien n'a été modifié. Vérifiez Internet puis réessayez.                                                       | لم يتغير شيء. تحققوا من الإنترنت ثم أعيدوا المحاولة.                |
| Réessayer                                                                                                     | إعادة المحاولة                                                      |
| Dernière lecture il y a 12 min                                                                                | آخر تحديث قبل 12 دقيقة                                              |
| Modifié depuis un autre appareil                                                                              | عُدِّل من جهاز آخر                                                     |
| Voici la version actuelle. Reprenez votre changement si besoin.                                               | هذه هي النسخة الحالية. أعيدوا تغييركم إن لزم.                       |
| Modifié sur la tablette, le 23 déc.                                                                           | عُدِّل على اللوحة بتاريخ 23 ديسمبر                                     |
| Rechargez la tablette                                                                                         | أعيدوا تحميل اللوحة                                                 |
| Elle n'a pas encore la dernière version. Les modifications reprendront dès qu'elle sera rechargée.            | لم تحصل اللوحة بعد على آخر إصدار. يعود التعديل بمجرد إعادة تحميلها. |
| Pas envoyé : liste pleine                                                                                     | لم يُرسَل: القائمة ممتلئة                                             |
| 8 habitudes sur 8. Supprimez-en une : celle-ci partira toute seule.                                           | 8 عادات من 8. احذفوا واحدة: وستُرسَل هذه تلقائيًا.                     |
| « … » a changé en ligne                                                                                       | تغيّرت «…» عبر الإنترنت                                              |
| Quelqu'un a modifié cette récompense avant vous : sa version est gardée (12 étoiles au lieu de 10).           | عدّل أحدهم هذه المكافأة قبلكم: تم الاحتفاظ بنسخته (12 نجمة بدل 10).  |
| Compris / Sur la tablette                                                                                     | فهمت / على اللوحة                                                   |

À vérifier en particulier : la forme des nombres (voir décision D3), « اللوحة » pour la tablette (déjà utilisé dans l'application),
le pluriel de « 8 عادات من 8 », et l'accord de « مكافأة » (féminin) dans les phrases de réponse.

## 6. Ce que le code devra réutiliser

Les cartes `.card`, la bande `.band` (ou `.bar` du mode parent), les boutons `.btn`, `.btn2`, `.btn2.main`, la feuille `openSheet`,
`ill()` pour les dessins, `L`, `G`, `N`, `pl`, `esc()`. Nouveaux : une rangée de menu (icône, titre, détail, flèche), une
étiquette d'état (`.tag`), le sélecteur de dessin, le compteur ± ; tous petits. Rien ne s'ajoute au poids des images.
Le poids du code (310 Ko sur 340) est à mesurer à chaque lot.

## 7. Décisions qui te reviennent

| N°  | Question                                                                  | Ma recommandation                                                                                   |
| --- | ------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| D1  | « Refuser » demande-t-il une confirmation ?                               | Non, comme les habitudes aujourd'hui ; « Annuler » sert de filet                                    |
| D2  | « Aujourd'hui » (la vue actuelle) reste-t-il dans le menu de l'enfant ?   | Oui, en groupe « Suivi » : c'est ce que tu ouvres le plus souvent                                   |
| D3  | Chiffres en arabe : 0123 ou ٠١٢٣ ?                                        | 0123 partout, comme dans l'application aujourd'hui (la maquette arabe les utilise)                  |
| D4  | Les rubriques « Bientôt » sont-elles visibles dès maintenant ?            | Oui, grisées : elles réservent la place et annoncent la suite ; sinon on les cache jusqu'à leur lot |
| D5  | Sur le téléphone, retour des réponses « Refusée » : garde-t-on la trace ? | Oui pendant 7 jours, puis elle disparaît                                                            |
| D6  | Dessin d'une récompense : combien de choix dans la feuille ?              | 12, comme sur la tablette (à confirmer avec le catalogue existant)                                  |

## 8. Non vérifié

- Maquettes statiques, pas encore des écrans : aucune interaction n'a été essayée.
- Les textes arabes n'ont pas été relus par un arabophone.
- L'ordre exact des dessins disponibles et le nombre de choix viennent de l'hypothèse D6 ; je n'ai pas relu le catalogue d'icônes.
- La largeur de tablette est testée à 1024 px seulement ; à 768 px le menu de gauche passerait en liste au-dessus (à valider au codage).
- Le poids du code n'est pas mesuré.

---

## 9. Validation (2026-12-23)

Le propriétaire a validé les maquettes et les six recommandations D1 à D6 sans changement :
D1 Refuser sans confirmation ; D2 « Aujourd'hui » reste dans le menu ; D3 chiffres 0123 ; D4 rubriques « Bientôt » visibles et grisées ;
D5 trace des « Refusée » gardée 7 jours ; D6 12 dessins au choix (à confirmer avec le catalogue existant).
Les textes arabes restent à faire relire par un arabophone avant la publication.

## 10. Vérifié avant de coder (2026-12-23)

- **Dessins : 11, pas 12.** C'est le catalogue réel d'une récompense (`ICONES_RW`, `src/data/recompenses-defaut.js`) :
  cadeau, coupe, livre, cinéma, vélo, gâteau, arbre, dé, fusée, médaille, cœur. Ceux de la maquette (glace, pizza,
  manette…) sont des remplaçants. Les habitudes et les bonnes actions ont leur propre dessin, à regarder au lot 3.
- **À 768 px, pas de maquette.** Proposé : les écrans du téléphone, un par un, plus larges. Les deux colonnes commencent
  à 900 px, comme dans l'espace parent de la tablette (`parent.css`).
- **Trace « Refusée » : le nom manque.** Une demande refusée disparaît de la copie, et la table `demandes` ne garde que son
  identifiant. Le téléphone qui a répondu peut retenir le nom ; celui de l'autre parent dira seulement « Récompense ».
- **Les listes sont déjà dans la copie** : les trois rubriques peuvent les afficher avant les lots 2 et 3, sans « Ajouter »
  ni modification.
- Les maquettes et les captures ne sont pas dans le dépôt.

## 11. Découpage choisi : deux PR (2026-12-23)

1. **PR 1** : répondre aux récompenses, accueil famille, menu par enfant, « Aujourd'hui », « Bientôt », grand écran. Les
   trois listes se lisent et se modifient encore sur la tablette.
2. **PR 2** : modifier les trois listes depuis le téléphone (lots 2 et 3), avec les états d à h.

Écarts de la PR 1 avec la maquette : la bande du haut garde la hauteur et le décor de l'application ; les rubriques
utilisent ses icônes au trait ; pas de « 6 sur 30 », puisque rien ne s'ajoute encore depuis le téléphone.

Choix du propriétaire (2026-12-24) : une flèche ronde à la place du mot « Actualiser », et un drapeau à la place du nom
de la langue. Pour l'arabe, c'est le drapeau de la langue (« ض » sur fond vert), pas celui d'un pays.
