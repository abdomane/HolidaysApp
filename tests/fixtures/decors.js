// Des décors fabriqués, tels que la base les rend.
export const PHOTO = 'data:image/webp;base64,UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEADsD+JaQAA3AAAAAA';
export const decor = (plus = {}) => ({
  id: 'aid',
  nom_fr: 'Aïd',
  nom_ar: 'العيد',
  phrase_fr: 'Aïd moubarak !',
  phrase_ar: 'عيد مبارك!',
  debut: '2026-12-20',
  fin: '2026-12-26',
  chaque_annee: false,
  couleur_haut: '#0F7E60',
  couleur_bas: '#08604A',
  dessins: ['lune', 'star', 'gift'],
  photo: null,
  actif: true,
  ...plus,
});
export const AID = decor({photo: PHOTO});
