# Les e-mails de Zahrati

À coller dans Supabase, « Authentication » > « Emails » > « Templates », sur le projet de test **et** sur celui de
production. Invitation : arabe validé le
2027-01-02. Mot de passe oublié : arabe encore à relire ([liste](traductions-a-relire.md)).

Expéditeur (« SMTP Settings ») : `Zahrati`, adresse `hello@zahrati.app`, par Resend (depuis le 2027-01-02, en test et en
production). La clé d'envoi reste dans Supabase : jamais dans le dépôt.

> **Pas avant la nouvelle application.** Ces modèles ouvrent directement l'application, qui doit savoir lire ce lien. Ordre
> des gestes : [MISE-EN-PRODUCTION.md](MISE-EN-PRODUCTION.md), « Le lien direct des e-mails ». Un modèle collé trop tôt
> donne un lien que l'application ignore ; les anciens modèles, eux, marchent avec les deux versions.

## Le lien

`{{ .RedirectTo }}#token_hash={{ .TokenHash }}&type=invite` (ou `type=recovery`) : ne rien y changer.

- `{{ .RedirectTo }}` est l'adresse de l'application, demandée à l'envoi et contrôlée par Supabase (« URL Configuration »).
  Le même modèle sert donc aux deux projets.
- Le lien ne passe plus par `supabase.co`. Le jeton est après le `#` : il n'est envoyé à aucun serveur quand la page
  s'ouvre, et l'application le retire aussitôt de l'adresse et de l'historique.
- Il n'est utilisé qu'après « Continuer », dans l'application. Une messagerie qui ouvre les liens toute seule ne le
  consomme donc pas.

Les liens déjà envoyés avec l'ancien modèle (`{{ .ConfirmationURL }}`) continuent de marcher.

## Invitation : « Invite user »

Il sert à deux chemins : une famille invitée depuis la page `admin/`, et une personne qui a tapé un code dans l'application.

Sujet :

```text
زهرتي: دعوة لكم | Zahrati : votre invitation
```

Message :

```html
<div dir="rtl" lang="ar">
  <p>السلام عليكم،</p>
  <p>أنتم مدعوون إلى «زهرتي»، التطبيق الذي يساعد الأطفال على متابعة مهامهم اليومية.</p>
  <p><a href="{{ .RedirectTo }}#token_hash={{ .TokenHash }}&type=invite">اختيار كلمة المرور</a></p>
  <p>يُستعمل الرابط مرة واحدة فقط. إذا كنتم لا تعرفون من دعاكم، فتجاهلوا هذه الرسالة.</p>
</div>
<div dir="ltr" lang="fr">
  <p>Bonjour,</p>
  <p>
    Vous êtes invité à rejoindre Zahrati, l'application qui aide les enfants à suivre leurs missions de chaque
    jour.
  </p>
  <p><a href="{{ .RedirectTo }}#token_hash={{ .TokenHash }}&type=invite">Choisir mon mot de passe</a></p>
  <p>Le lien ne sert qu'une fois. Si vous ne savez pas qui vous invite, ignorez ce message.</p>
</div>
<p dir="ltr">Zahrati - Muslim Kids Routine<br />hello@zahrati.app</p>
```

## Mot de passe oublié : « Reset password »

Sujet :

```text
زهرتي: كلمة المرور الجديدة | Zahrati : votre nouveau mot de passe
```

Message :

```html
<div dir="rtl" lang="ar">
  <p>السلام عليكم،</p>
  <p>طلبتم كلمة مرور جديدة لتطبيق «زهرتي».</p>
  <p><a href="{{ .RedirectTo }}#token_hash={{ .TokenHash }}&type=recovery">اختيار كلمة مرور جديدة</a></p>
  <p>إذا لم تطلبوا شيئًا، فتجاهلوا هذه الرسالة: لن تتغير كلمة المرور.</p>
</div>
<div dir="ltr" lang="fr">
  <p>Bonjour,</p>
  <p>Vous avez demandé un nouveau mot de passe pour l'application Zahrati.</p>
  <p>
    <a href="{{ .RedirectTo }}#token_hash={{ .TokenHash }}&type=recovery">Choisir un nouveau mot de passe</a>
  </p>
  <p>Si vous n'avez rien demandé, ignorez ce message : votre mot de passe ne change pas.</p>
</div>
<p dir="ltr">Zahrati - Muslim Kids Routine<br />hello@zahrati.app</p>
```

## Revenir en arrière

Remplacer les deux adresses de lien du modèle par `{{ .ConfirmationURL }}`. L'application lit toujours les deux formes.

## Indésirables

Le domaine d'envoi est vérifié dans Resend, mais neuf : les premiers messages peuvent arriver dans les indésirables. L'application le rappelle après
« Recevoir le lien ». Le lien direct retire une cause **probable** (l'adresse du lien n'était pas celle de l'expéditeur) ;
rien ne le prouve avant un essai vers Hotmail, et la réputation d'un domaine neuf demande du temps.
