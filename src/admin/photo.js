/* La photo d'un décor, réduite dans le navigateur : 640 × 360 au plus, et assez légère pour les tablettes. */
const LARGEUR = 640,
  HAUTEUR = 360,
  MAX = 80000; // en caractères ; la base refuse au-delà de 90 000

/* Rend l'image en texte (« data:image/… »), ou '' si le fichier n'est pas une image lisible. */
export async function reduire(fichier) {
  let image;
  try {
    image = await createImageBitmap(fichier);
  } catch {
    return '';
  }
  const toile = document.createElement('canvas');
  toile.width = LARGEUR;
  toile.height = HAUTEUR;
  const c = toile.getContext('2d'),
    e = Math.max(LARGEUR / image.width, HAUTEUR / image.height),
    [l, h] = [image.width * e, image.height * e];
  c.fillStyle = '#fff'; // une image transparente ne devient pas noire en JPEG
  c.fillRect(0, 0, LARGEUR, HAUTEUR);
  c.drawImage(image, (LARGEUR - l) / 2, (HAUTEUR - h) / 2, l, h);
  /* Safari ne sait pas écrire le WebP : il rend du PNG, d'où le JPEG */
  const type = toile.toDataURL('image/webp').startsWith('data:image/webp') ? 'image/webp' : 'image/jpeg';
  for (const qualite of [0.85, 0.7, 0.55, 0.4, 0.25, 0.1]) {
    const texte = toile.toDataURL(type, qualite);
    if (texte.length <= MAX) return texte;
  }
  return '';
}
