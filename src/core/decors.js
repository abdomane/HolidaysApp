/* Les décors réglés en ligne par l'administrateur, remis dans la forme de data/periodes.js. Rien n'est cru sur parole :
   une ligne abîmée est ignorée, et le décor de l'application reste. */
import {okISO} from './dates.js';
import {obj} from './outils.js';

const ID = /^[a-z][a-z0-9]{1,19}$/,
  COULEUR = /^#[0-9a-f]{6}$/i,
  DESSIN = /^[a-z-]{2,20}$/;
export const PHOTO = /^data:image\/(webp|jpeg);base64,[A-Za-z0-9+/]+=*$/;
const texte = v => (typeof v === 'string' ? v.trim().slice(0, 60) : '');

function periode(d) {
  const n = [texte(d.nom_fr), texte(d.nom_ar)],
    salut = [texte(d.phrase_fr), texte(d.phrase_ar)],
    couleurs = [d.couleur_haut, d.couleur_bas],
    images = Array.isArray(d.dessins) ? d.dessins : [];
  if (![...n, ...salut].every(Boolean) || !couleurs.every(c => COULEUR.test(c))) return null;
  if (images.length !== 3 || !images.every(i => DESSIN.test(i))) return null;
  if (!okISO(d.debut) || !okISO(d.fin) || d.fin < d.debut) return null;
  const bornes = [d.debut, d.fin].map(x => (d.chaque_annee ? x.slice(5) : x));
  return {
    n,
    salut,
    couleurs,
    images,
    dates: [bornes],
    frise: [...images, ...images],
    photo: PHOTO.test(d.photo) ? d.photo : '',
  };
}
/* Les décors en ligne d'abord, puis ceux de l'application qu'ils ne remplacent pas. Un décor désactivé disparaît. */
export function fusionner(periodes, lignes) {
  const sortie = {},
    vus = new Set();
  for (const d of Array.isArray(lignes) ? lignes : []) {
    if (!obj(d) || !ID.test(d.id) || vus.has(d.id)) continue;
    const p = d.actif === false ? null : periode(d);
    if (!p && d.actif !== false) continue;
    vus.add(d.id);
    if (p) sortie[d.id] = {...periodes[d.id], ...p};
  }
  for (const [id, p] of Object.entries(periodes)) if (!vus.has(id)) sortie[id] = p;
  return sortie;
}
