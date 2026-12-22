# PROJET : texte de consentement du parent

> **À relire par le propriétaire. Ce texte n'est pas définitif, n'est validé par personne et n'est pas dans
> l'application.** Ce n'est pas un avis juridique. L'arabe est à relire par un arabophone. Aucune famille ne doit
> l'accepter en l'état.

Il répond à la partie « Consentement du parent » de la [note courte](rgpd-note-courte.md) : court, en deux langues,
et il nomme le caractère religieux possible des données.

## Le texte proposé

### Français

**Suivre vos enfants à distance : votre accord**

Pour vous montrer le programme de vos enfants sur votre téléphone, leur tablette envoie une copie de leurs données
en ligne.

- **Ce qui est envoyé** : le prénom ou surnom, les missions, les habitudes, les sourates, les étoiles, les pièces, les
  récompenses, les malus, les défis, et les textes saisis dans l'application.
- **Un point sensible** : les sourates et le Juz Amma peuvent révéler les convictions religieuses de votre famille.
- **Qui les voit** : les parents de votre famille. La personne qui gère l'application peut y accéder pour la réparer.
- **Où** : chez Supabase, à Francfort, dans l'Union européenne.
- **Combien de temps** : [durée à confirmer].
- **Votre choix** : vous pouvez refuser. L'application marche alors comme avant et les données restent sur la
  tablette. Vous pouvez aussi changer d'avis plus tard : [moyen à confirmer].

☐ J'exerce l'autorité parentale sur ces enfants et j'accepte que ces données, y compris celles qui peuvent révéler
des convictions religieuses, soient envoyées en ligne pour les suivre à distance.

Boutons : **J'accepte** / **Je refuse**

### Arabe

**متابعة أطفالكم عن بُعد: موافقتكم**

لعرض برنامج أطفالكم على هاتفكم، ترسل لوحتهم نسخة من بياناتهم عبر الإنترنت.

- **ما يُرسَل**: الاسم أو اللقب، والمهام، والعادات، والسور، والنجوم، والعملات، والمكافآت، والخصومات، والتحديات،
  والنصوص المكتوبة في التطبيق.
- **نقطة حساسة**: قد تكشف السور وجزء عمّ عن المعتقدات الدينية لعائلتكم.
- **من يراها**: الوالدان في عائلتكم. ويمكن للشخص الذي يدير التطبيق الوصول إليها لإصلاحه.
- **أين**: لدى Supabase، في فرانكفورت، داخل الاتحاد الأوروبي.
- **المدة**: [المدة قيد التأكيد].
- **الخيار لكم**: يمكنكم الرفض، فيعمل التطبيق كما كان وتبقى البيانات على اللوحة. ويمكنكم أيضًا تغيير رأيكم
  لاحقًا: [الطريقة قيد التأكيد].

☐ أمارس السلطة الأبوية على هؤلاء الأطفال، وأوافق على إرسال هذه البيانات عبر الإنترنت لمتابعتهم عن بُعد، بما فيها
البيانات التي قد تكشف عن معتقدات دينية.

الأزرار: **أوافق** / **أرفض**

## Ce que le propriétaire doit trancher

1. **La durée.** La note prévoit 24 mois sans connexion, puis effacement. Ce n'est pas codé : ne pas l'écrire dans le
   texte tant que ce n'est pas vrai.
2. **Le retrait.** La note prévoit la suppression du compte par le parent. Ce n'est pas codé non plus. En attendant,
   le texte pourrait dire « demandez-le à [contact] », et l'effacement se ferait à la main.
3. **Le contact** à indiquer pour une question ou un retrait. Pas d'adresse personnelle dans le dépôt, qui est public.
4. ~~Le second parent~~ : **tranché le 2026-12-22**, un seul accord par famille suffit, comme la base le prévoit. Deux
   accords compliqueraient tout si un parent refuse ou n'ouvre pas l'application. Phrase possible à ajouter, sans
   rien bloquer : « J'ai informé l'autre parent. »
5. **La phrase sur l'autorité parentale** : les neveux et nièces ont besoin de l'accord de leurs propres parents. Ce
   n'est pas au propriétaire de le donner pour eux.
6. **La version** : la base garde un texte court de 20 caractères au plus, avec la date et le parent. Proposition :
   `2027-01-a`. Un changement de sens du texte demande une nouvelle version et un nouvel accord.

## Quand il sera validé

- La case n'est jamais cochée d'avance, et rien n'est envoyé avant l'accord.
- Aujourd'hui, la famille est créée à la main (`supabase/outils/rattacher-parent.sql`) avec la version « essai ». Un
  écran d'accord est donc à coder avant toute donnée réelle en production.
- Le texte de l'application passera par `L('français', 'arabe')`, avec un test en arabe.
