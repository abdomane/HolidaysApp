/* Thème de l’enfant et langue de la page. */
import {THEMES} from '../data/themes.js';
import {AR, L} from '../i18n/langue.js';
import {STAT, STATA} from '../i18n/textes-fixes.js';
import {$$} from './dom.js';
import {st} from '../state/store.js';
import {showAlert} from './alerte.js';

/* Les onglets de l'écran Résultats, dans leur adresse : #tresor, #tresor/recompenses, #tresor/badges. */
export const ONGLETS = ['', 'recompenses', 'badges'];
export const VIEWS = ['aujourdhui', 'habitudes', 'hashr', 'jardin', 'tresor', 'defis', 'parent'];
export function applyTheme() {
  const t = THEMES[st.s.theme] || THEMES.rasp,
    r = document.documentElement.style;
  [
    ['--rasp', t.m],
    ['--rasp-d', t.d],
    ['--pink', t.g],
    ['--pink-2', t.g2],
    ['--ink', t.i],
    ['--ink-2', t.i2],
  ].forEach(([k, v]) => r.setProperty(k, v));
}
export function applyLang() {
  const ar = AR(),
    h = document.documentElement;
  h.lang = ar ? 'ar' : 'fr';
  h.dir = ar ? 'rtl' : 'ltr';
  document.title = L('Zahrati - Muslim Kids Routine', 'زهرتي - Muslim Kids Routine');
  showAlert();
  $$('[data-t]').forEach(el => {
    const v = STAT[el.dataset.t];
    if (v) el.textContent = v[ar ? 1 : 0];
  });
  $$('[data-ta]').forEach(el => {
    const v = STATA[el.dataset.ta];
    if (v) el.setAttribute('aria-label', v[ar ? 1 : 0]);
  });
}
