/* Les deux projets Supabase (région de Francfort). Les clés « publishable » sont publiques par conception :
   ce sont les règles d'accès de la base qui protègent les données. Aucune autre clé n'a sa place ici. */
export const PROJETS = {
  test: {
    url: 'https://blsocgfhkxlgkjtrpirz.supabase.co',
    cle: 'sb_publishable_cMklj2-5ygy4FwmHXHB1Hg_HjcUH2d9',
  },
  production: {
    url: 'https://bvosethvvzxayzbylsbp.supabase.co',
    cle: 'sb_publishable_8zOFrjpApYviMNH7g9xpyg_8eqIOxLQ',
  },
};

const LOCALES = ['127.0.0.1', 'localhost'],
  ANCIENNE = 'abdomane.github.io',
  TABLETTES = ['zahrati.app', ANCIENNE];
export const NOUVELLE_ADRESSE = 'https://zahrati.app/';

/* La production demande les deux : une construction faite pour elle (main, voir deploy.yml) et l'adresse publiée.
   Tout le reste, dont la branche dev, le développement et les tests, va au projet de test. */
export const projetPour = (hote, version) =>
  version === 'production' && TABLETTES.includes(hote) ? PROJETS.production : PROJETS.test;

/* La version de dev, publiée à sa propre adresse. */
export const versionEssai = (hote, version) =>
  version === 'test' && !!hote && ![...LOCALES, ...TABLETTES].includes(hote);

/* Le suivi à distance s'affiche en développement, sur la version d'essai, et sur les tablettes avec la version de main.
   Sans compte parent ni code de liaison, une tablette n'envoie rien ; elle lit
   seulement les décors (decorsOuverts, plus bas) : voir les tests « application publiée ».
   Pour le refermer sur les tablettes, retirer la dernière condition. */
export const suiviOuvert = (hote, version) =>
  LOCALES.includes(hote) ||
  versionEssai(hote, version) ||
  (TABLETTES.includes(hote) && version === 'production');

/* GitHub Pages, quitté le 2026-12-27 : l'application y marche encore, le temps d'emporter les données. */
export const ancienneAdresse = (hote, version) => hote === ANCIENNE && version === 'production';

/* Les décors réglés en ligne : partout où le suivi est ouvert, sauf en local, où rien ne doit dépendre d'un serveur. */
export const decorsOuverts = (hote, version) => suiviOuvert(hote, version) && !LOCALES.includes(hote);

/* Les rapports d'erreurs techniques (erreurs.js) : ni en local, ni depuis l'ancienne adresse. */
export const rapportsOuverts = (hote, version) =>
  decorsOuverts(hote, version) && !ancienneAdresse(hote, version);
