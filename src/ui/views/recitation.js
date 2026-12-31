/* « J'ai récité » : ce que voit l'enfant, et la demande chez le parent (core/declaration.js). */
import {iso} from '../../core/dates.js';
import {aRedemander, attentes, definitive} from '../../core/declaration.js';
import {isDone} from '../../core/memorisation.js';
import {NB, esc} from '../../core/texte.js';
import {dLow} from '../../i18n/dates.js';
import {G, L} from '../../i18n/langue.js';
import {mWhat} from '../../regles/libelles.js';
import {ui} from '../../state/interface.js';
import {st} from '../../state/store.js';
import {$} from '../dom.js';

const quand = dem => esc(dLow(iso(new Date(dem.at))));

export const EN_ATTENTE = () => L('En attente de Papa ou Maman', 'بانتظار بابا أو ماما');
const attend = dem =>
  esc(
    L(
      `Tu as dit que tu as récité ${mWhat(dem)}. Papa ou Maman va te répondre.`,
      G(
        `قلتِ إنكِ سمّعتِ ${mWhat(dem)}. سيجيبكِ بابا أو ماما.`,
        `قلتَ إنك سمّعتَ ${mWhat(dem)}. سيجيبك بابا أو ماما.`,
      ),
    ),
  );
const encourage = dem =>
  esc(
    L(
      `Pas encore, mais tu y es presque${NB}! Révise ${mWhat(dem)}, puis récite encore.`,
      G(
        `ليس بعد، لكنكِ اقتربتِ! راجعي ${mWhat(dem)}، ثم سمّعي مرة أخرى.`,
        `ليس بعد، لكنك اقتربت! راجع ${mWhat(dem)}، ثم سمّع مرة أخرى.`,
      ),
    ),
  );
const annuler = pid =>
  `<button class="lnk" data-act="recite-non" data-id="${esc(pid)}">${L('Annuler ma demande', 'إلغاء طلبي')}</button>`;
export const boutonRecite = (pid = st.s.pid) =>
  `<button class="btn gold" data-act="recite" data-id="${esc(pid)}">${L('J’ai récité', 'لقد سمّعتُ')}</button>`;

/* Dans la mission, un jour de récitation : le message et les boutons selon la réponse. */
export const missionEnAttente = () => `<p class="msg">${attend(st.dem)}</p>${annuler(st.s.pid)}`;
export const messagePasEncore = () => (st.dem?.e === 'non' ? `<p class="yay">${encourage(st.dem)}</p>` : '');

/* Au-dessus des missions : la demande d'un autre plan, ou d'un jour où sa mission ne la montre pas. */
export function afficherDemande(P, ds, ro) {
  const visible = v => v.s.pid === st.s.pid && !ro && ds.on.includes('h') && P.by[ui.day]?.kind === 'recit';
  const cartes = [...attentes(st), ...aRedemander(st)]
    .filter(v => !visible(v))
    .map(v =>
      v.dem.e
        ? `<p>${encourage(v.dem)}</p>${boutonRecite(v.s.pid)}`
        : `<small>${EN_ATTENTE()}</small><p>${attend(v.dem)}</p>${annuler(v.s.pid)}`,
    );
  $('#demande').hidden = !cartes.length;
  $('#demande').innerHTML = cartes.length ? `<div>${cartes.join('')}</div>` : '';
}
/* La récitation attend le parent : la carte « À faire maintenant » passe à la mission suivante. */
export const recitationEnAttente = (d, P) =>
  P.by[d]?.kind === 'recit' && !!st.dem && !st.dem.e && !isDone(st, d, 'h', P.by[d]);

/* Chez le parent : le lendemain ou plus tard, confirmer est définitif, donc demandé une fois de plus. */
export const confirmation = v =>
  definitive(v) && {
    titre: L(`Confirmer la récitation de ${quand(v.dem)}${NB}?`, `تأكيد التسميع ليوم ${quand(v.dem)}؟`),
    texte: L(
      'Votre enfant reçoit les mêmes étoiles que si vous aviez répondu ce jour-là. Vous ne pourrez plus l’annuler.',
      'يحصل طفلكم على النجوم نفسها كما لو أجبتم في ذلك اليوم. لن يمكنكم إلغاء التأكيد بعد ذلك.',
    ),
  };
