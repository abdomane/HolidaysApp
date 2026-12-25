/* Répondre à une demande de récompense, sur la tablette ou depuis le téléphone d'un parent. Les étoiles sont réservées
   dès la demande : accorder ne vérifie rien de plus. */
export function refuserRecompense(k, id) {
  k.rw.req = k.rw.req.filter(q => q.id !== id);
}
/* Renvoie la demande accordée, ou null si elle n'attend plus. */
export function accorderRecompense(k, id, at) {
  const q = k.rw.req.find(x => x.id === id);
  if (!q) return null;
  refuserRecompense(k, id);
  k.rw.got.push({...q, at});
  return q;
}
