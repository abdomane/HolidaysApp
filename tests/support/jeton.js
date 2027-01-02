// Un faux jeton de session, avec le niveau que la page de l'administrateur y lit : aal1 (mot de passe seul) ou aal2
// (mot de passe et code). Sans signature : aucun serveur ne l'accepterait.
const partie = o => Buffer.from(JSON.stringify(o)).toString('base64url');

export const jeton = aal => `${partie({alg: 'none'})}.${partie({aal, sub: 'compte-invente'})}.essai`;
