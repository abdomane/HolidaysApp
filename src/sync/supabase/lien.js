/* L'adresse sur laquelle Supabase renvoie après un e-mail (invitation, mot de passe oublié) :
   …#access_token=…&refresh_token=…&type=invite, ou …#error=…&error_code=otp_expired si le lien ne vaut plus rien. */
const JETON = /^[\w.-]+$/;

/* {type, acces, suite}, {perime: true}, ou null si l'adresse n'est pas celle d'un tel lien. */
export function lireLien(hash) {
  const p = new URLSearchParams(hash.replace(/^#/, ''));
  if (p.has('error_code')) return {perime: true};
  const [type, acces, suite] = ['type', 'access_token', 'refresh_token'].map(n => p.get(n) || '');
  if (!['invite', 'recovery'].includes(type) || !JETON.test(acces) || !JETON.test(suite)) return null;
  return {type, acces, suite};
}
