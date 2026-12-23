/* Les thèmes de période livrés avec l'application. L'administrateur les change ou en ajoute sans publier de version,
   depuis sa page (docs/DECORS.md) ; ceux-ci servent sans réseau. Un thème de cette liste :
   - n : son nom, et salut : la phrase affichée à l'enfant (français, arabe) ;
   - dates : du premier au dernier jour. « MM-JJ » revient chaque année, « AAAA-MM-JJ » ne sert qu'une fois ;
   - couleurs : le dégradé de l'en-tête, du haut vers le bas (assez foncées pour y lire du blanc) ;
   - images : les dessins de l'en-tête (les deux premiers encadrent aussi la phrase), et frise : les six du bas de la
     fiche à imprimer. Ce sont des noms de ui/components/illustrations.js ;
   - coloriage : le numéro du premier dessin à colorier de la fiche (facultatif).
   Si deux thèmes se croisent, le premier de la liste l'emporte.
   Le Ramadan suit la lune : ses dates sont une prévision, à revoir chaque année. */
export const PERIODES = {
  ramadan: {
    n: ['Ramadan', 'رمضان'],
    salut: ['Ramadan moubarak !', 'رمضان مبارك!'],
    dates: [['2027-02-08', '2027-03-09']],
    couleurs: ['#4C3D9E', '#2E2A78'],
    images: ['lanterne', 'lune', 'star'],
    frise: ['lanterne', 'star', 'book', 'lune', 'gift', 'lanterne'],
    coloriage: 3,
  },
  hiver: {
    n: ['Fin d’année', 'نهاية السنة'],
    salut: ['Belle fin d’année !', 'نهاية سنة سعيدة!'],
    dates: [['12-19', '01-03']],
    couleurs: ['#1F6FA8', '#154C7D'],
    images: ['flocon', 'gift', 'star'],
    frise: ['flocon', 'gift', 'rocket', 'star', 'cake', 'flocon'],
  },
  ete: {
    n: ['Été', 'الصيف'],
    salut: ['Bel été !', 'صيف سعيد!'],
    dates: [['07-01', '08-31']],
    couleurs: ['#B4530A', '#93400A'],
    images: ['soleil', 'flower', 'tree'],
    frise: ['soleil', 'flower', 'tree', 'sprout', 'drop', 'soleil'],
    coloriage: 2,
  },
};
