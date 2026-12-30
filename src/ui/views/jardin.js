/* Écran Jardin. */
import {IDS} from '../../data/programme.js';
import {parse, today} from '../../core/dates.js';
import {L} from '../../i18n/langue.js';
import {pl} from '../../i18n/nombres.js';
import {dLong, dWeek} from '../../i18n/dates.js';
import {$} from '../dom.js';
import {st} from '../../state/store.js';
import {esc} from '../../core/texte.js';
import {has} from '../../state/enfant.js';
import {chiffreLibre} from '../../regles/libelles.js';
import {TT, dayStat, totals} from '../../core/memorisation.js';
import {flower} from '../components/dessins.js';
import {ill} from '../components/illustrations.js';
import {titresJumeaux} from './sourate.js';

export function renderJardin(P) {
  titresJumeaux();
  const t = totals(st, P),
    T = today();
  const figs = [
    [t.full, L(pl(t.full, 'fleur éclose', 'fleurs écloses'), 'الزهرات المتفتّحة'), 1],
    [`${t.learned}<small>/${TT(st)}</small>`, L('versets de ma sourate', 'آيات سورتي'), has('h')],
    [
      `${t.juz}<small>/${st.s.rev.l.length}</small>`,
      L('sourates révisées', 'السور المراجَعة'),
      has('j') && st.s.rev.l.length,
    ],
    [t.stories, L(pl(t.stories, 'histoire lue', 'histoires lues'), 'القصص المقروءة'), has('l')],
    [t.pages, L(pl(t.pages, 'page écrite', 'pages écrites'), 'الصفحات المكتوبة'), has('e')],
    [t.enDays, L(pl(t.enDays, 'jour d’anglais', 'jours d’anglais'), 'أيام الإنجليزية'), has('a')],
  ];
  const libres = st.s.tasks.filter(id => !IDS.includes(id));
  $('#jfigs').innerHTML = figs
    .filter(f => f[2])
    .map(([v, l]) => `<div class="fig"><b>${v}</b><span>${l}</span></div>`)
    .concat(libres.map(id => `<div class="fig libre">${chiffreLibre(id)}</div>`))
    .join('');
  $('#garden').innerHTML = P.all
    .map(d => {
      const ds = dayStat(st, d, P),
        isT = d === T,
        fut = d > T,
        rc = P.rec.includes(d);
      const lab = isT
        ? L('Aujourd’hui', 'اليوم')
        : ds.rest
          ? L('Repos', 'راحة')
          : rc
            ? L('Récitation', 'التسميع')
            : ds.full
              ? L('Fleurie', 'متفتّحة')
              : fut
                ? ''
                : L(`${ds.n} sur ${ds.req.length}`, `${ds.n} من ${ds.req.length}`);
      return `<button class="gd${isT ? ' tdy' : ''}${fut ? ' fut' : ''}" data-act="open-day" data-d="${d}" aria-label="${esc(dLong(d))}"><span class="w">${esc(dWeek(d))}</span><span class="n">${parse(d).getDate()}</span>${fut && !ds.full ? ill('sprout', 'fl') : flower(d, P)}<span class="lb">${lab}</span></button>`;
    })
    .join('');
}
