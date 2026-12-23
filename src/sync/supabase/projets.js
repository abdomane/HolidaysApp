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

/* La production demande les deux : une construction faite pour elle (main, voir deploy.yml) et l'adresse publiée.
   Tout le reste, dont la branche dev, le développement et les tests, va au projet de test. */
export const projetPour = (hote, version) =>
  version === 'production' && hote === 'abdomane.github.io' ? PROJETS.production : PROJETS.test;

/* Le suivi à distance reste invisible sur les tablettes tant que la production n'est pas prête :
   seuls le développement et les tests l'affichent. */
export const suiviOuvert = hote => ['127.0.0.1', 'localhost'].includes(hote);
