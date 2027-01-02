/* L'adresse ouverte par un e-mail (invitation, mot de passe oublié). Deux formes (docs/MODELES-EMAIL.md) :
   - directe : …#token_hash=…&type=invite. Rien n'est encore utilisé : il faut un geste du parent (client.ouvrirLien) ;
   - ancienne, après un passage par Supabase : …#access_token=…&refresh_token=…&type=invite, ou
     …#error=…&error_code=otp_expired si le lien ne vaut plus rien.
   Tout est après le « # » : le navigateur ne l'envoie à aucun serveur. */
const JETON = /^[\w.-]+$/;

/* {type, jeton}, {type, acces, suite}, {perime: true}, ou null si l'adresse n'est pas celle d'un tel lien. */
export function lireLien(hash) {
  const p = new URLSearchParams(hash.replace(/^#/, ''));
  if (p.has('error_code')) return {perime: true};
  const [type, jeton, acces, suite] = ['type', 'token_hash', 'access_token', 'refresh_token'].map(
    n => p.get(n) || '',
  );
  if (!['invite', 'recovery'].includes(type)) return null;
  if (JETON.test(jeton)) return {type, jeton};
  if (!JETON.test(acces) || !JETON.test(suite)) return null;
  return {type, acces, suite};
}
