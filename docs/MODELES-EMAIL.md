# Les e-mails de Zahrati

À coller dans Supabase, « Authentication » > « Emails » > « Templates », sur le projet de test **et** sur celui de
production. `{{ .ConfirmationURL }}` est le lien : ne pas le modifier. L'arabe reste à relire
([liste](traductions-a-relire.md)).

Expéditeur (« SMTP Settings ») : `Zahrati`, adresse `hello@zahrati.app`, par Resend (depuis le 2027-01-02, en test et en
production). La clé d'envoi reste dans Supabase : jamais dans le dépôt.

## Invitation : « Invite user »

Sujet :

```text
Votre invitation à Zahrati | دعوتكم إلى تطبيق زهرتي
```

Message :

```html
<p>Bonjour,</p>
<p>
  Un parent que vous connaissez vous a donné un code pour l'application Zahrati. Vous venez de l'utiliser avec
  cette adresse.
</p>
<p><a href="{{ .ConfirmationURL }}">Choisir mon mot de passe</a></p>
<p>Le lien ne sert qu'une fois. Si vous n'avez rien demandé, ignorez ce message.</p>
<div dir="rtl" lang="ar">
  <p>السلام عليكم،</p>
  <p>أعطاكم أحد الوالدين الذين تعرفونهم رمزًا لتطبيق «زهرتي»، وقد استعملتموه للتو مع هذا العنوان.</p>
  <p><a href="{{ .ConfirmationURL }}">اختيار كلمة المرور</a></p>
  <p>يُستعمل الرابط مرة واحدة فقط. إذا لم تطلبوا شيئًا، فتجاهلوا هذه الرسالة.</p>
</div>
<p>Zahrati - Muslim Kids Routine<br />hello.zahrati@gmail.com</p>
```

## Mot de passe oublié : « Reset password »

Sujet :

```text
Zahrati : votre nouveau mot de passe | زهرتي: كلمة المرور الجديدة
```

Message :

```html
<p>Bonjour,</p>
<p>Vous avez demandé un nouveau mot de passe pour l'application Zahrati.</p>
<p><a href="{{ .ConfirmationURL }}">Choisir un nouveau mot de passe</a></p>
<p>Si vous n'avez rien demandé, ignorez ce message : votre mot de passe ne change pas.</p>
<div dir="rtl" lang="ar">
  <p>السلام عليكم،</p>
  <p>طلبتم كلمة مرور جديدة لتطبيق «زهرتي».</p>
  <p><a href="{{ .ConfirmationURL }}">اختيار كلمة مرور جديدة</a></p>
  <p>إذا لم تطلبوا شيئًا، فتجاهلوا هذه الرسالة: لن تتغير كلمة المرور.</p>
</div>
<p>Zahrati - Muslim Kids Routine<br />hello.zahrati@gmail.com</p>
```

## Indésirables

L'adresse d'envoi est neuve : les premiers messages peuvent arriver dans les indésirables. L'application le rappelle après
« Recevoir le lien ». Le domaine `zahrati.app` est vérifié dans Resend.
