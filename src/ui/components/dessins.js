/* Collier de la sourate (ou médaille pour les garçons) et fleur du jour. */
import {IDS} from '../../data/programme.js';
import {today} from '../../core/dates.js';
import {AR, L} from '../../i18n/langue.js';
import {st} from '../../state/store.js';
import {esc, f1} from '../../core/texte.js';
import {tColor} from '../../regles/taches.js';
import {spk} from '../icones.js';
import {ill} from './illustrations.js';
import {medaille, nomMedaille} from './medaille.js';
import {rang} from './rang.js';
import {ui} from '../../state/interface.js';
import {TT, dayStat, learned, plan} from '../../core/memorisation.js';

export function necklace(box, big) {
  if (!box) return;
  const W = Math.round(box.clientWidth);
  if (W < 60) return;
  box.dataset.w = W;
  const T = TT(st),
    A = st.s.mem.a,
    Lr = learned(st),
    P = plan(st),
    row = P.by[big ? today() : ui.day],
    rtl = AR();
  let tf = 0,
    tt = -1;
  if (row && row.kind === 'learn' && row.n > 0 && row.planned) {
    tf = row.from;
    tt = row.to;
  }
  const etat = {T, A, appris: Lr, tf, tt, anim: ui.anim, sens: rtl ? -1 : 1},
    enMedaille = st.s.g === 'm',
    label = L(`${T} perles, ${Lr} versets appris`, `${T} لؤلؤة، ${Lr} محفوظة`);
  if (!big) return rang(box, W, etat, enMedaille, enMedaille ? nomMedaille(T, Lr) : label);
  if (enMedaille) return medaille(box, W, etat);
  const narrow = W < 620,
    sag = narrow ? Math.min(W * 0.34, 180) : Math.min(W * 0.19, 200);
  const top = 22,
    px = narrow ? 18 : 42,
    x0 = px,
    x1 = W - px,
    cx = W / 2,
    cy = top + 2 * sag;
  const N0 = 240,
    pts = [[x0, top]],
    len = [0];
  for (let i = 1; i <= N0; i++) {
    const t = i / N0,
      u = 1 - t,
      p = [u * u * x0 + 2 * u * t * cx + t * t * x1, u * u * top + 2 * u * t * cy + t * t * top],
      q = pts[i - 1];
    pts.push(p);
    len.push(len[i - 1] + Math.hypot(p[0] - q[0], p[1] - q[1]));
  }
  const Lg = len[N0],
    at = l => {
      let i = 1;
      while (i < N0 && len[i] < l) i++;
      const a = pts[i - 1],
        b = pts[i],
        f = (l - len[i - 1]) / (len[i] - len[i - 1] || 1);
      return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
    };
  const m = 10,
    sp = (Lg - 2 * m) / T,
    r = Math.max(3, Math.min(23, sp * 0.46));
  const R = Math.max(13, Math.min(40, Math.max(r, 9) * 1.7)),
    low = top + sag,
    pcy = low + r + R + 8,
    H = Math.ceil(pcy + R + 16);
  const full = !!st.rec || Lr >= T,
    gold = '#FFC23D',
    thread = 'rgba(255,255,255,.7)';
  let s = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(label)}"><defs><mask id="mkb"><circle cx="${f1(cx)}" cy="${f1(pcy)}" r="${f1(R)}" fill="#fff"/><circle cx="${f1(cx + R * 0.42)}" cy="${f1(pcy - R * 0.3)}" r="${f1(R * 0.8)}" fill="#000"/></mask></defs>`;
  s += [
    [0.5, 0.1, 8],
    [0.36, 0.3, 5],
    [0.65, 0.27, 6],
    [0.06, 0.84, 9],
    [0.94, 0.8, 7],
  ]
    .map(([fx, fy, z]) => spk(W * fx, H * fy, z * (narrow ? 0.8 : 1.2), 'rgba(255,255,255,.5)'))
    .join('');
  s += `<path d="M${x0} ${top}Q${f1(cx)} ${f1(cy)} ${x1} ${top}" fill="none" stroke="${thread}" stroke-width="2"/>`;
  s += `<line x1="${f1(cx)}" y1="${f1(low)}" x2="${f1(cx)}" y2="${f1(pcy - R)}" stroke="${full ? gold : thread}" stroke-width="2"/><circle cx="${f1(cx)}" cy="${f1(pcy - R - 2)}" r="4" fill="none" stroke="${gold}" stroke-width="2.4"/>`;
  s +=
    `<circle cx="${f1(cx)}" cy="${f1(pcy)}" r="${f1(R)}" fill="${full ? 'url(#gGold)' : 'url(#gPearl)'}" mask="url(#mkb)"/>` +
    spk(cx + R * 0.5, pcy - R * 0.12, R * 0.24, gold);
  s += `<circle cx="${x0}" cy="${top}" r="5" fill="${gold}"/><circle cx="${x1}" cy="${top}" r="5" fill="${gold}"/>`;
  for (let i = 0; i < T; i++) {
    let [x, y] = at(m + sp * (i + 0.5));
    if (rtl) x = W - x;
    const v = A + i,
      hv = i < Lr,
      tg = !hv && v >= tf && v <= tt,
      pop = hv && ui.anim && i + 1 > ui.anim[0] && i + 1 <= ui.anim[1];
    s += `<g transform="translate(${f1(x)} ${f1(y)})"><g class="pe${hv ? ' has' : ''}${tg ? ' tg' : ''}${pop ? ' pop' : ''}"${pop ? ` style="animation-delay:${(i - ui.anim[0]) * 120}ms"` : ''}><circle r="${f1(r)}" class="pb"/>`;
    if (hv && r >= 5)
      s += `<ellipse cx="${f1(-r * 0.32)}" cy="${f1(-r * 0.36)}" rx="${f1(r * 0.3)}" ry="${f1(r * 0.2)}" fill="#fff" opacity=".9"/>`;
    if (r >= 16)
      s += `<text class="pn" y="1" style="font-size:${Math.round(r * (v > 99 ? 0.62 : 0.8))}px">${v}</text>`;
    s += '</g></g>';
  }
  box.innerHTML = s + '</svg>';
}
const PET = 'M0,-7 C-17,-15 -12,-41 0,-41 C12,-41 17,-15 0,-7Z';
export function flower(d, P, cls = '') {
  const ds = dayStat(st, d, P),
    on = ds.on,
    k = on.length || 1;
  const gp = on
    .map((id, i) => {
      const fait = ds.done.includes(id),
        angle = f1((360 / k) * i);
      return `<path class="pt ${IDS.includes(id) ? 't-' + id : ''} ${fait ? 'y' : ds.req.includes(id) ? 'q' : 'o'}"${IDS.includes(id) ? '' : ` style="--pc:${tColor(id)}"`} transform="rotate(${angle})" d="${PET}"/>${fait ? `<ellipse class="ph" cx="-4" cy="-27" rx="2.6" ry="7" transform="rotate(${angle})"/>` : ''}`;
    })
    .join('');
  /* une journée complète : la fleur souriante en pâte à modeler */
  if (ds.full) return ill('flower', `fl ${cls}`);
  return `<svg class="fl ${cls}" viewBox="-50 -50 100 100" aria-hidden="true" focusable="false">${gp}<circle r="11" fill="url(#gPearl)" stroke="#fff" stroke-width="2"/><ellipse cx="-3.5" cy="-4" rx="3.4" ry="2.3" fill="#fff" opacity=".9"/></svg>`;
}
