/* Le bilan d'un plan : ce qui a été fait, jour par jour, sans texte ni langue. */
import {juzCount, totals} from './memorisation.js';

export const anglaisNote = x => !!(((x.a && x.a.k) || []).length || ((x.a && x.a.n) || '').trim());

/* k : l'enfant avec le plan à raconter affiché ; P : ce plan calculé. */
export function bilan(k, P) {
  const cnt = juzCount(k),
    stories = [],
    pages = [],
    eng = [];
  for (const d of Object.keys(k.d).sort()) {
    const x = k.d[d];
    if (!x) continue;
    (x.l || []).forEach((l, i) => stories.push([d, (l && l.t) || '', i]));
    if (x.e && x.e.p) pages.push([d, x.e.p, x.e.b]);
    if (anglaisNote(x)) eng.push([d, x.a]);
  }
  const revised = Object.keys(cnt)
    .map(Number)
    .sort((a, b) => b - a);
  return {cnt, t: totals(k, P), revised, todo: k.s.rev.l.filter(n => !cnt[n]), stories, pages, eng};
}
