let lireLangue = () => 'fr';
let lireGenre = () => 'f';

/* Branche les textes sur la langue choisie et sur le genre de l’enfant affiché. */
export function brancherLangue(langue, genre) {
  lireLangue = langue;
  lireGenre = genre;
}

export const AR = () => lireLangue() === 'ar';
/* En arabe, sans isolement, « −5 » se dessine « 5− » : le signe reste avec son nombre, écrit de gauche à droite.
   L le fait pour ses textes ; un nombre signé composé hors de L passe par isoler(). */
const enSens = t => (typeof t === 'string' ? t.replace(/\u2066?([+−][0-9?]+)\u2069?/g, '\u2066$1\u2069') : t);
export const isoler = t => (AR() ? enSens(t) : t);
export const L = (f, a) => (AR() ? enSens(a) : f);
export const G = (f, m) => (lireGenre() === 'm' ? m : f);
/* Le texte d'un autre enfant que celui qui est affiché : ses accords, le temps de fn. */
export function avecGenre(genre, fn) {
  const avant = lireGenre;
  lireGenre = () => genre;
  try {
    return fn();
  } finally {
    lireGenre = avant;
  }
}
