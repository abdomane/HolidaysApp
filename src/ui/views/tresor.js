/* Écran Étoiles. */
import {iso} from '../../core/dates.js';
import {G, L} from '../../i18n/langue.js';
import {N, pl} from '../../i18n/nombres.js';
import {dLow} from '../../i18n/dates.js';
import {$} from '../dom.js';
import {st} from '../../state/store.js';
import {esc} from '../../core/texte.js';
import {rwName} from '../../regles/taches.js';
import {ic} from '../icones.js';
import {malName, malusList, mv} from '../../regles/famille.js';
import {badge} from '../components/badge.js';
import {renderPieces} from './pieces.js';
import {badges, stars} from '../../regles/etoiles.js';

export function renderTresor(P) {
  renderPieces();
  const S = stars(st, P),
    B = badges(st, P);
  $('#tr-lead').textContent = L(
    'Gagne des étoiles avec tes missions, puis échange-les contre des récompenses.',
    G('اربحي نجومًا بمهامك، ثم بدّليها بمكافآت.', 'اربح نجومًا بمهامك، ثم بدّلها بمكافآت.'),
  );
  $('#tr-n').textContent = S.avail;
  $('#tr-sub').textContent = L(
    `${pl(S.avail, 'étoile', 'étoiles')} à dépenser` + (S.held ? `, ${S.held} en attente` : ''),
    'نجوم يمكنك صرفها' + (S.held ? `، ${S.held} قيد الانتظار` : ''),
  );
  $('#tr-rw').innerHTML = st.rw.list.length
    ? st.rw.list
        .map(r => {
          const pend = st.rw.req.find(q => q.rid === r.id),
            can = S.avail >= r.c,
            pct = Math.min(100, Math.round((S.avail / r.c) * 100));
          const act = pend
            ? `<p class="pend">${L('Demande envoyée à Papa ou Maman', 'أُرسل الطلب إلى بابا أو ماما')}</p><button class="btn gold" data-act="rw-ok" data-id="${esc(pend.id)}">${L('Papa ou Maman valide', 'بابا أو ماما يوافق')}</button><button class="lnk" data-act="rw-cancel" data-id="${esc(pend.id)}">${L('Annuler ma demande', 'إلغاء طلبي')}</button>`
            : can
              ? `<button class="btn" data-act="rw-ask" data-id="${esc(r.id)}">${L('Je la demande', 'أطلبها')}</button>`
              : `<p class="need">${L(`Encore ${N(r.c - S.avail, 'st')}`, `بقي ${N(r.c - S.avail, 'st')}`)}</p>`;
          return `<article class="rw${can && !pend ? ' can' : ''}${pend ? ' pnd' : ''}"><div class="rwh"><h3>${esc(rwName(r))}</h3><span class="cost">${ic('star')}${r.c}</span></div>${pend ? '' : `<div class="bar"><i style="width:${pct}%"></i></div>`}${act}</article>`;
        })
        .join('')
    : `<p class="small">${L('Papa ou Maman peut ajouter des récompenses dans l’Espace parent.', 'يمكن لبابا أو ماما إضافة مكافآت في ركن الوالدين.')}</p>`;
  $('#tr-got').innerHTML = st.rw.got
    .slice()
    .reverse()
    .map(
      x =>
        `<li>${ic('gift')}<span><b>${esc(rwName(x))}</b><small>${L('Obtenue ', 'حصلتُ عليها يوم ')}${esc(dLow(iso(new Date(x.at))))}</small></span></li>`,
    )
    .join('');
  const ML = malusList(st.gid);
  $('#e-mal').hidden = !ML.length;
  $('#tr-mal').innerHTML = ML.length
    ? `<h3 class="malt">${L('Mes malus', 'خصوماتي')}</h3><ul class="mals">${ML.map(e => `<li class="${e.r ? 'r' : ''}"><span><b>${esc(malName(e))}</b><small>${esc(dLow(e.d))}${e.r ? L(', rattrapé : la moitié est effacée', '، تم تداركه: مُحي نصفه') : ''}</small></span><b class="v">−${mv(e)}</b></li>`).join('')}</ul><p class="small" style="margin-top:10px">${L('Un malus rattrapé (une prière rattrapée, des excuses…) est divisé par deux : parles-en avec Papa ou Maman.', G('الخصم الذي تم تداركه (قضاء صلاة، اعتذار…) يُقسَم على اثنين: تحدثي مع بابا أو ماما.', 'الخصم الذي تم تداركه (قضاء صلاة، اعتذار…) يُقسَم على اثنين: تحدث مع بابا أو ماما.'))}</p>`
    : '';
  $('#tr-badges').innerHTML = B.map(
    b =>
      `<div class="bg${b.ok ? ' ok' : ''}">${badge(b, 92)}<b>${esc(b.n)}</b><small>${esc(b.desc)}</small>${b.ok ? '' : `<div class="mini" aria-label="${L(`${b.cur} sur ${b.goal}`, `${b.cur} من ${b.goal}`)}"><i style="width:${Math.round((b.cur / b.goal) * 100)}%"></i></div>`}</div>`,
  ).join('');
}
