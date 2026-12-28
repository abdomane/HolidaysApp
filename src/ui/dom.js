/* Raccourcis vers le document. */

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export function isTyping() {
  const a = document.activeElement;
  return !!a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && !/^(radio|checkbox|button)$/.test(a.type);
}
/* De quoi retrouver, après un nouvel affichage, l'élément qui avait le focus. */
export function focusKey(el) {
  if (el.id) return '#' + CSS.escape(el.id);
  const a = el.dataset && el.dataset.act;
  if (!a) return null;
  let s = `[data-act="${CSS.escape(a)}"]`;
  for (const k of ['k', 'n', 'm', 'd', 't', 'i', 'v', 'id'])
    if (el.dataset[k] != null) s += `[data-${k}="${CSS.escape(el.dataset[k])}"]`;
  return s;
}
