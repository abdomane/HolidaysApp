/* Mise en forme de texte, sans navigateur. */

export const esc = v =>
  String(v ?? '').replace(
    /[&<>"']/g,
    c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'})[c],
  );
export const NB = '\u00a0';
export const f1 = v => (Math.round(v * 10) / 10).toString();
export const wj = s => String(s).replace(/-/g, '-\u2060');
