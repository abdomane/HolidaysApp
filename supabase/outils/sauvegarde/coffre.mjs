// Le fichier chiffré de l'export. Une phrase secrète, scrypt pour en tirer les clés, AES-256-GCM pour le contenu.
// En clair au début : la marque, le numéro de format et la date, pour repérer les vieux exports sans la phrase.
//
//   marque (12) | format (1) | date en ms (8) | sel (16) | iv (12) | sceau de l'en-tête (32) | contenu | sceau (16)
//
// Le sceau de l'en-tête dépend de la phrase : il sépare « mauvaise phrase » de « fichier abîmé ».
import {
  createCipheriv,
  createDecipheriv,
  createHmac,
  randomBytes,
  scryptSync,
  timingSafeEqual,
} from 'node:crypto';

/* Un refus prévu, avec un message à montrer tel quel. */
export class Refus extends Error {}

const MARQUE = Buffer.from('ZAHRATI-BASE', 'ascii');
const FORMAT = 1;
const TETE = 49;
const DEBUT = TETE + 32;
const SCEAU = 16;
// 128 Mo de mémoire par essai : une phrase se devine très lentement. À changer seulement avec un nouveau format.
const SCRYPT = {N: 2 ** 17, r: 8, p: 1, maxmem: 2 ** 28};

const cles = (phrase, sel) => {
  const tout = scryptSync(phrase.normalize('NFC'), sel, 64, SCRYPT);
  return {contenu: tout.subarray(0, 32), entete: tout.subarray(32)};
};
const sceller = (tete, cle) => createHmac('sha256', cle).update(tete).digest();

export const LONGUEUR_PHRASE = 20;
export function controlerPhrase(phrase) {
  if (phrase.trim().length < LONGUEUR_PHRASE)
    throw new Refus(
      `Phrase secrète trop courte : il faut au moins ${LONGUEUR_PHRASE} caractères, par exemple six mots au hasard.`,
    );
}

export function chiffrer(clair, phrase, date = new Date()) {
  controlerPhrase(phrase);
  const quand = Buffer.alloc(8);
  quand.writeBigUInt64BE(BigInt(date.getTime()));
  const sel = randomBytes(16);
  const iv = randomBytes(12);
  const tete = Buffer.concat([MARQUE, Buffer.from([FORMAT]), quand, sel, iv]);
  const k = cles(phrase, sel);
  const c = createCipheriv('aes-256-gcm', k.contenu, iv).setAAD(tete);
  return Buffer.concat([tete, sceller(tete, k.entete), c.update(clair), c.final(), c.getAuthTag()]);
}

/* La date écrite dans l'en-tête, ou null si ce n'est pas un export. Sans la phrase, elle n'est pas prouvée. */
export function dateDe(debut) {
  if (debut.length < TETE || !debut.subarray(0, MARQUE.length).equals(MARQUE)) return null;
  return new Date(Number(debut.readBigUInt64BE(MARQUE.length + 1)));
}

/* Rend le contenu en clair, seulement si tout le fichier est intact. */
export function dechiffrer(fichier, phrase) {
  if (!dateDe(fichier)) throw new Refus('Ce fichier n’est pas un export de Zahrati, ou son début est abîmé.');
  if (fichier[MARQUE.length] !== FORMAT)
    throw new Refus('Cet export vient d’une autre version de l’outil, ou son début est abîmé.');
  if (fichier.length < DEBUT + SCEAU) throw new Refus('Fichier incomplet : il manque la fin.');
  const tete = fichier.subarray(0, TETE);
  const k = cles(phrase, tete.subarray(21, 37));
  if (!timingSafeEqual(sceller(tete, k.entete), fichier.subarray(TETE, DEBUT)))
    throw new Refus(
      'Phrase secrète refusée. Si tu es sûr de ta phrase, c’est le début du fichier qui est abîmé.',
    );
  const d = createDecipheriv('aes-256-gcm', k.contenu, tete.subarray(37), {authTagLength: SCEAU});
  d.setAAD(tete).setAuthTag(fichier.subarray(-SCEAU));
  const clair = d.update(fichier.subarray(DEBUT, -SCEAU));
  try {
    d.final();
  } catch {
    throw new Refus(
      'Fichier abîmé ou incomplet : la phrase est bonne, mais le contenu a changé. Il est inutilisable.',
    );
  }
  return clair;
}
