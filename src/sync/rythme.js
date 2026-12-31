/* Quand la tablette parle au serveur. Le rythme régulier est ici et nulle part ailleurs : le serveur pourra un jour le
   donner (ADR 0007). Entre deux, on échange à l'ouverture, au retour dans l'application ou du réseau, et peu après un
   changement. Application cachée : rien, sauf un changement qui attend de partir. */
export const RYTHME = 15 * 60000;
export const ECART = 60000; // des retours rapprochés ne donnent qu'un échange

/* Jusqu'à un dixième de plus, pour que les tablettes ne reviennent pas toutes ensemble. */
export const etale = (ms, hasard = Math.random) => Math.round(ms * (1 + hasard() / 10));
/* Après des échecs de suite : 1, 2, 4, 8 minutes, puis le rythme régulier. */
export const reprise = (echecs, hasard) => etale(Math.min(ECART * 2 ** (echecs - 1), RYTHME), hasard);

/* Au retour dans l'application ou du réseau : faut-il échanger tout de suite ? essai : l'heure du dernier échange
   tenté. Le réseau qui revient après un échec n'attend pas. */
export function aRefaire({essai, attente, echecs}, heure, reseau) {
  const age = heure - essai;
  return attente || (reseau && echecs > 0) || !(age >= 0 && age < ECART);
}
