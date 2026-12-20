let lireLangue = () => 'fr';
let lireGenre = () => 'f';

/* Branche les textes sur la langue choisie et sur le genre de l’enfant affiché. */
export function brancherLangue(langue, genre) {
  lireLangue = langue;
  lireGenre = genre;
}

export const AR = () => lireLangue() === 'ar';
export const L = (f, a) => (AR() ? a : f);
export const G = (f, m) => (lireGenre() === 'm' ? m : f);
