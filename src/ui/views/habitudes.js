/* Écran Habitudes : la liste du jour, à cocher ; le parent valide, les pièces d'or arrivent ensuite. */
import {today} from '../../core/dates.js';
import {G, L} from '../../i18n/langue.js';
import {N} from '../../i18n/nombres.js';
import {dLong} from '../../i18n/dates.js';
import {$} from '../dom.js';
import {st} from '../../state/store.js';
import {esc} from '../../core/texte.js';
import {etat, progres} from '../../core/habitudes.js';
import {haName} from '../../regles/taches.js';
import {ic} from '../icones.js';
import {ill} from '../components/illustrations.js';
import {HA0} from '../../data/habitudes-defaut.js';

/* Les habitudes de départ ont un dessin en relief ; si le parent a changé le dessin, on montre le sien. */
const DESSIN_DE_DEPART = {lit: 'bed', dents: 'brush', eau: 'drop', lire: 'book'};
export const dessin = h => {
  const d0 = HA0.find(x => x[0] === h.k);
  return d0 && DESSIN_DE_DEPART[h.k] && h.i === d0[4] ? ill(DESSIN_DE_DEPART[h.k]) : esc(h.i);
};
/* Ce que dit une ligne : la valeur à gagner, l'attente, ou ce qui a été gagné. À 0 pièce, aucun « +0 ». */
function noteDe(h, jour, e) {
  if (e === 'attente') return L('En attente de Papa ou Maman', 'بانتظار بابا أو ماما');
  if (!e) return h.c ? L(`+${N(h.c, 'pc')}`, `+${N(h.c, 'pc')}`) : '';
  const n = st.ba.got.find(x => x.h === h.id && x.jr === jour).n;
  return n ? L(`Validée : +${N(n, 'pc')}`, `مؤكَّدة: +${N(n, 'pc')}`) : L('Validée', 'مؤكَّدة');
}
/* La phrase du bas ne promet des pièces que pour les habitudes qui en donnent. */
function promesse(liste) {
  if (liste.every(h => h.c > 0))
    return L(
      'Chaque habitude validée par Papa ou Maman te donne des pièces d’or.',
      'كل عادة يؤكّدها بابا أو ماما تمنحك عملات ذهبية.',
    );
  return liste.some(h => h.c > 0)
    ? L(
        'Papa ou Maman valide tes habitudes. Certaines te donnent aussi des pièces d’or.',
        'يؤكّد بابا أو ماما عاداتك. بعضها يمنحك عملات ذهبية أيضًا.',
      )
    : L(
        'Papa ou Maman valide les habitudes que tu as cochées.',
        'يؤكّد بابا أو ماما العادات التي وضعت عليها علامة.',
      );
}
const ligne = (h, jour) => {
  const e = etat(st, h.id, jour),
    nom = esc(haName(h)),
    note = noteDe(h, jour, e),
    action = {
      '': L('Cocher', 'وضع علامة'),
      attente: L('Décocher', 'إزالة العلامة'),
      validee: L('Validée', 'مؤكَّدة'),
    }[e];
  return `<li class="hr ${e}"><span class="hem" aria-hidden="true">${dessin(h)}</span><span class="htx"><b>${nom}</b>${note ? `<small>${note}</small>` : ''}</span><button class="hk" data-act="ha-tick" data-id="${esc(h.id)}" aria-pressed="${e !== ''}" aria-label="${nom} : ${action}" ${e === 'validee' ? 'disabled' : ''}>${ic('check')}</button></li>`;
};

export function phraseHabitudes() {
  $('#ha-lead').textContent =
    `${dLong(today())}. ${L('Coche ce que tu as fait : Papa ou Maman valide.', G('ضعي علامة على ما فعلتِ: يؤكّد بابا أو ماما.', 'ضع علامة على ما فعلتَ: يؤكّد بابا أو ماما.'))}`;
}
export function renderHabitudes() {
  const jour = today(),
    {faites, total} = progres(st, jour);
  if (!total) {
    $('#ha-body').innerHTML =
      `<div class="card vide">${ill('owl', 'vh')}<p>${L('Pas encore d’habitude. Papa ou Maman peut en ajouter dans l’espace parent.', 'لا توجد عادات بعد. يمكن لبابا أو ماما إضافتها من ركن الوالدين.')}</p></div>`;
    return;
  }
  const pct = Math.round((faites / total) * 100);
  const bravo =
    faites === total
      ? `<div class="hbravo">${ill('trophy', 'hb')}<b>${L('Toutes tes habitudes sont faites : bravo !', G('أنجزتِ كل عاداتك: أحسنتِ!', 'أنجزتَ كل عاداتك: أحسنتَ!'))}</b></div>`
      : '';
  $('#ha-body').innerHTML =
    `${bravo}<div class="hprog"><div class="hpt"><b>${faites}/${total}</b><span>${L('habitudes aujourd’hui', 'عادات اليوم')}</span></div><div class="hbar" role="progressbar" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${faites}"><i style="width:${pct}%"></i></div></div><ul class="hl">${st.ha.list.map(h => ligne(h, jour)).join('')}</ul><p class="note">${promesse(st.ha.list)}</p>`;
}
