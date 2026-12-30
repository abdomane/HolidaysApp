/* Espace parent : les sourates que l'enfant connaît déjà, récitées avant ou ailleurs. */
import {JUZ} from '../../data/juz.js';
import {SAR, SFR} from '../../data/sourates.js';
import {rng} from '../../core/outils.js';
import {parSourate, termine} from '../../core/plans.js';
import {esc} from '../../core/texte.js';
import {G, L} from '../../i18n/langue.js';
import {N} from '../../i18n/nombres.js';
import {has} from '../../state/enfant.js';
import {ui} from '../../state/interface.js';
import {st} from '../../state/store.js';
import {ic} from '../icones.js';

export function carteConnues(who) {
  const lignes = parSourate(st).filter(s => s.acquise),
    acquises = new Set(lignes.map(s => s.n)),
    recitees = new Set(lignes.filter(s => !s.connue).map(s => s.n)),
    conn = st.conn || [],
    aRevoir = has('j') && !termine(st) ? conn.filter(n => !st.s.rev.l.includes(n)).length : 0;
  const juz = JUZ.map(([k, f, a, lo, hi]) => {
    const oui = rng(lo, hi).every(n => acquises.has(n));
    return `<button class="chip" data-act="connj" data-k="${k}" aria-pressed="${oui}">${L(f, a)}</button>`;
  }).join('');
  const cases = SFR.map((f, i) => {
    const n = i + 1,
      oui = acquises.has(n);
    return `<button class="sp${oui ? ' on' : ''}" data-act="conn" data-n="${n}" aria-pressed="${oui}"${
      recitees.has(n) ? ' disabled' : ''
    }><b>${n}</b><span>${esc(L(f, SAR[i]))}${
      recitees.has(n) ? `<small>${L('Récitée ici', 'سُمّعت هنا')}</small>` : ''
    }</span>${oui ? ic('check') : ''}</button>`;
  }).join('');
  return `<div class="card" id="c-conn"><h2>${L('Sourates déjà connues', 'سور محفوظة من قبل')}</h2>
    <p class="small">${L(
      `Cochez les sourates que ${who} connaît déjà en entier : leur badge apparaît, sans étoile ni pièce d’or.`,
      `يُرجى تحديد السور التي ${G('تحفظها', 'يحفظها')} ${who} كاملة من قبل: تظهر شاراتها دون نجوم ولا عملات ذهبية.`,
    )}</p>
    <p class="lab">${L('Ajouter ou retirer un juz entier', 'إضافة أو إزالة جزء كامل')}</p><div class="chips">${juz}</div>
    <p class="small" id="k-nb">${L(`Acquises : ${N(acquises.size, 's')}`, `المحفوظ: ${N(acquises.size, 's')}`)}</p>
    <details class="pick" id="k-pick"${ui.connOpen ? ' open' : ''}>
      <summary>${L('Choisir sourate par sourate', 'اختيار سورة سورة')}</summary><div class="pg2">${cases}</div></details>
    ${
      aRevoir
        ? `<button class="btn2" data-act="conn-rev">${L(
            `Ajouter aux révisions du plan (${aRevoir})`,
            `إضافتها إلى مراجعات البرنامج (${aRevoir})`,
          )}</button>`
        : ''
    }</div>`;
}
