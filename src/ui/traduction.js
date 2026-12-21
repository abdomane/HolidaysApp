/* Proposition de traduction d'un court nom (récompense, bonne action, malus) par un service en ligne.
   Seul le texte saisi est envoyé : ni prénom, ni donnée de l'enfant. Le parent relit et corrige. */
export async function traduire(texte, de, vers) {
  const u = new URL('https://api.mymemory.translated.net/get');
  u.searchParams.set('q', texte);
  u.searchParams.set('langpair', `${de}|${vers}`);
  const r = await fetch(u, {signal: AbortSignal.timeout(8000)});
  if (!r.ok) throw new Error('service');
  const j = await r.json();
  const t = j && j.responseData && j.responseData.translatedText;
  if (String(j && j.responseStatus) !== '200' || typeof t !== 'string' || !t.trim()) throw new Error('vide');
  return t.trim().slice(0, 60);
}
