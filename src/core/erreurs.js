/* Ce qu'un rapport d'erreur technique a le droit de contenir (docs/securite/conception-erreurs.md). Tout vient d'une
   liste fixe ou est un nombre. Le message de l'erreur n'est jamais repris : il cite parfois les données de l'enfant. */

/* Les deux listes sont aussi dans la base, qui les vérifie (migration 17) : elles changent ensemble. */
export const TYPES = [
  'Error',
  'TypeError',
  'ReferenceError',
  'RangeError',
  'SyntaxError',
  'URIError',
  'AggregateError',
  'AbortError',
  'DataCloneError',
  'InvalidAccessError',
  'InvalidCharacterError',
  'InvalidStateError',
  'NetworkError',
  'NotAllowedError',
  'NotFoundError',
  'NotSupportedError',
  'QuotaExceededError',
  'SecurityError',
  'TimeoutError',
  'UnknownError',
];
/* La vue affichée (ui.view, ou « suivi » sur le téléphone du parent) → le nom envoyé. */
export const ECRANS = {
  aujourdhui: 'missions',
  habitudes: 'habitudes',
  hashr: 'sourate',
  jardin: 'jardin',
  tresor: 'resultats',
  defis: 'defis',
  parent: 'parent',
  suivi: 'telephone',
};
export const DEMARRAGE = 'demarrage';

/* « ligne:colonne » dans notre fichier, « inconnu » pour une promesse refusée sans trace, ou '' : l'erreur n'est pas à
   nous (extension du navigateur, script d'un autre site, simple avertissement du navigateur). */
function endroit(erreur, source, script) {
  let pile = String(erreur?.stack ?? '');
  /* Chrome met le message en tête de la pile : il est retiré. Ailleurs, la pile commence par « fonction@adresse ». */
  const message = String(erreur?.message ?? ''),
    debut = pile.indexOf(message);
  if (debut >= 0 && !/[@\n]/.test(pile.slice(0, debut))) pile = pile.slice(debut + message.length);
  const suite = pile.split(`${script}:`)[1]?.match(/^(\d{1,5}):(\d{1,7})/);
  if (suite) return `${suite[1]}:${suite[2]}`;
  if (source) return source.filename === script ? `${source.lineno}:${source.colno}` : '';
  return /:\d+:\d+/.test(pile) ? '' : 'inconnu';
}

/* source : l'événement « error », absent pour une promesse. script : l'adresse de notre fichier. */
export function rapport({erreur, source, script, vue}) {
  const ou = endroit(erreur, source, script);
  if (!ou) return null;
  return {
    ecran: Object.hasOwn(ECRANS, vue ?? '') ? ECRANS[vue] : DEMARRAGE,
    type: TYPES.find(t => t === erreur?.name) ?? 'autre',
    endroit: ou,
  };
}
