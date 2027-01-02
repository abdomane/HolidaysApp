# PROJET : texte de consentement du parent

> **À relire par le propriétaire avant toute donnée réelle.** Ce n'est pas un avis juridique. Le texte exact est
> maintenant dans l'application (`src/ui/views/accord.js`), dans un écran encore caché aux tablettes. L'arabe est à
> relire.

Il répond à la partie « Consentement du parent » de la [note courte](rgpd-note-courte.md) : court, en deux langues,
et il nomme le caractère religieux possible des données.

## Le texte

Il est dans `src/ui/views/accord.js`, en français et en arabe, et nulle part ailleurs pour ne pas en avoir deux
versions. Par rapport au premier projet, deux points sont précisés :

- **Combien de temps** : tant que l'accord est gardé, et une seule copie par enfant. Les 24 mois n'y sont pas, car
  l'effacement automatique n'est pas codé.
- **Ce qui est prévu** (version `2027-01-e`, 2027-01-01) : retrouver un enfant sur une nouvelle tablette, et des totaux sans
  nom. Un point à part le dit « pas encore disponible ».
- **Changer d'avis** : le bouton « Demander le retrait » arrête l'envoi tout de suite, puis les données sont effacées.

## Ce que le propriétaire doit trancher

1. ~~La durée~~ : **24 mois sans connexion**, puis effacement (accord du 2026-12-23). L'effacement automatique n'est
   pas codé : ne pas le promettre dans le texte tant que ce n'est pas vrai.
2. ~~Le retrait~~ : un bouton **« Demander le retrait »** dans l'espace du parent (accord du 2026-12-23), codé.
   L'effacement se fait à la main : `supabase/outils/effacer-apres-retrait.sql`. Le RGPD donne un mois pour répondre.
3. ~~Le contact~~ : ce même bouton. Aucune adresse n'est publiée.
4. ~~Le second parent~~ : **tranché le 2026-12-22**, un seul accord par famille suffit, comme la base le prévoit. Deux
   accords compliqueraient tout si un parent refuse ou n'ouvre pas l'application. Phrase possible à ajouter, sans
   rien bloquer : « J'ai informé l'autre parent. »
5. **La phrase sur l'autorité parentale** : les neveux et nièces ont besoin de l'accord de leurs propres parents. Ce
   n'est pas au propriétaire de le donner pour eux.
6. **La version** : la base garde un texte court de 20 caractères au plus, avec la date et le parent. Proposition :
   `2027-01-b` (grande famille, 2026-12-26). Un changement de sens du texte demande une nouvelle version et un nouvel accord.

## Comment l'application s'en sert

- La case n'est jamais cochée d'avance. Sans accord, la base refuse de créer un code : rien ne peut être envoyé.
- La version est `VERSION_ACCORD` (`src/data/accord.js`). La changer redemande l'accord à chaque famille ; refuser le
  nouveau texte propose le retrait.
- `rattacher-parent.sql` crée la famille **sans** accord : le parent le donne lui-même à sa première connexion.
