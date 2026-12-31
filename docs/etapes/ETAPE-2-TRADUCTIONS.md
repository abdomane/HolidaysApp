# Étape 2 — Endroits à modifier

> **2026-12-31** : les restes de Firebase, laissés de côté ici, sont retirés.

Cette liste est un aide-mémoire : les corrections décrites ci-dessous ne sont pas appliquées au code. Amira est fictive.
Les modifications Firebase prévues dans le backlog sont laissées de côté.

Les propositions arabes ont été relues par l’agent spécialisé, qui ne relève plus d’erreur de sens, d’accord ou de RTL.
Une validation finale par un arabophone reste nécessaire avant publication.

## 1. Choix du parent

- `src/ui/components/qui.js:40` — libellé `Parent` : remplacer `الوالدان` par `أحد الوالدين`.
- `tests/e2e/bascule.spec.js:35` — mettre à jour le texte arabe attendu de la page de choix.
- `docs/traductions-a-relire.md:557` — mettre à jour la ligne « Page de choix / Parent » ; la laisser en attente de validation.

## 2. Défis en cours

- `src/ui/views/suivi-famille.js:300-305` — sous-titre du bouton Défis. Remplacer
  `إنشاء تحدٍّ ومتابعة الجارية` par `إنشاء تحدٍّ والاطّلاع على التحديات الجارية`.
- `tests/e2e/defis-telephone.spec.js` — dans `ouvrirDefis`, ajouter une assertion du sous-titre en français et en arabe.
- `docs/traductions-a-relire.md:41` — mettre à jour la ligne « Créer un défi, voir ceux en cours » ; la laisser en attente.

## 3. Phrase sur l’objection par e-mail

- `src/i18n/politique.js:148-152` — clarifier la phrase française et son arabe associé :
  - Français proposé : « L’autre parent peut aussi s’y opposer en écrivant à cette même adresse, même sans compte. »
  - Arabe proposé : `يمكن للوالد الآخر أيضًا الاعتراض على ذلك بإرسال رسالة إلى عنوان البريد الإلكتروني نفسه، حتى من دون حساب.`
- `docs/traductions-a-relire.md:220` — mettre à jour la ligne de la politique ; la laisser en attente.
- `docs/securite/politique-confidentialite-projet.md:171` — aligner le texte arabe du projet de politique.

## 4. Sens d’écriture des noms latins dans la politique

- `src/i18n/politique.js:154-157` — isoler `CNIL` et `www.cnil.fr` avec `<bdi dir="ltr">…</bdi>` dans le texte arabe.
- `docs/traductions-a-relire.md:221` et `docs/securite/politique-confidentialite-projet.md:172` — refléter ces balises dans les textes de référence.
- `tests/e2e/pages-legales.spec.js` — vérifier que les deux éléments sont présents dans des éléments `bdi[dir="ltr"]` en arabe.

## 5. Adresse du site dans la page de suppression de compte

- `src/i18n/politique.js:203-206` — entourer `zahrati.app` de `<bdi dir="ltr">…</bdi>` dans le texte arabe.
- `docs/traductions-a-relire.md:108` — refléter l’isolation RTL dans la ligne correspondante.
- `tests/e2e/pages-legales.spec.js` — vérifier `zahrati.app` dans un élément `bdi[dir="ltr"]`.

## Vérifications à relancer après les changements

```text
npx playwright test bascule defis-telephone pages-legales
npm run textes
npx eslint src/ui/components/qui.js src/ui/views/suivi-famille.js src/i18n/politique.js \
  tests/e2e/bascule.spec.js tests/e2e/defis-telephone.spec.js tests/e2e/pages-legales.spec.js
```
