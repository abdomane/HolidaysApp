/* Écran Étoiles. */
import {iso} from '../../core/dates.js';
import {G, L, isoler} from '../../i18n/langue.js';
import {N, pl} from '../../i18n/nombres.js';
import {dLow} from '../../i18n/dates.js';
import {$} from '../dom.js';
import {st, store} from '../../state/store.js';
import {ui} from '../../state/interface.js';
import {NB, esc} from '../../core/texte.js';
import {rwName, tColor, tIcon, tName} from '../../regles/taches.js';
import {IDS} from '../../data/programme.js';
import {vues} from '../../core/plans.js';
import {possedees} from '../../core/pieces.js';
import {ICONE_DE_DEPART} from '../../data/recompenses-defaut.js';
import {ill} from '../components/illustrations.js';
import {ic} from '../icones.js';
import {malName, malusList, mv} from '../../regles/famille.js';
import {badge} from '../components/badge.js';
import {renderPieces} from './pieces.js';
import {derniersMots} from './mots.js';
import {carteNiveau} from './progression.js';
import {badges, detail, stars} from '../../regles/etoiles.js';

/* Colonne « Mes étoiles » : d'où viennent les étoiles gagnées, puis ce qu'il en reste. */
function colonneEtoiles(P, S) {
  const D = detail(st, P),
    autre = id => {
      const c = vues(st)
        .map(v => v.s.cust[id])
        .find(Boolean);
      return tName(id) || (c && c.t) || L('Autre tâche', 'مهمة أخرى');
    },
    ids = [...IDS, ...Object.keys(D.taches).filter(id => !IDS.includes(id))].filter(id => D.taches[id]),
    ligne = (icone, nom, sous, n, col, plus = '') =>
      `<li>${icone ? `<span class="di" style="color:${col}">${icone}</span>` : '<span class="di"></span>'}<span><b>${esc(nom)}</b>${sous ? `<small>${esc(sous)}</small>` : ''}${plus}</span><b class="gain">${isoler(`+${n}`)}</b></li>`;
  const rows = [
    ...ids.map(id =>
      ligne(
        ic(tIcon(id)),
        autre(id),
        L(`${N(D.taches[id], 'm')} ${pl(D.taches[id], 'faite', 'faites')}`, N(D.taches[id], 'm')),
        D.taches[id],
        tColor(id),
      ),
    ),
    D.fleurs
      ? ligne(
          ic('flower'),
          L('Journées complètes', 'أيام مكتملة'),
          N(D.fleurs / 2, 'f'),
          D.fleurs,
          'var(--rasp)',
        )
      : '',
    D.recit
      ? ligne(
          ic('crown'),
          L('Récitation de sourate', 'تسميع سورة'),
          N(D.recitations, 's'),
          D.recit,
          'var(--gold)',
        )
      : '',
    D.bonus
      ? ligne(
          ill('gift', 'petit'),
          L('Bonus de Papa ou Maman', 'مكافآت من بابا أو ماما'),
          '',
          D.bonus,
          'var(--rasp)',
          derniersMots(),
        )
      : '',
    D.prix
      ? ligne(ill('trophy', 'petit'), L('Prix des défis', 'جوائز التحديات'), '', D.prix, 'var(--gold)')
      : '',
    D.converties
      ? ligne(
          ill('coin', 'petit'),
          L('Pièces d’or converties', 'عملات ذهبية محوّلة'),
          '',
          D.converties,
          'var(--gold)',
        )
      : '',
  ].join('');
  const bilan = (nom, v, cls = '') =>
    `<li class="${cls}"><span><b>${nom}</b></span><b class="v">${v}</b></li>`;
  const reste = [
    bilan(L('Gagnées en tout', 'المجموع المكتسب'), S.earned),
    S.spent ? bilan(L('Dépensées en récompenses', 'صُرفت في المكافآت'), isoler('−' + S.spent)) : '',
    S.held
      ? bilan(L('Réservées (demandes en attente)', 'محجوزة (طلبات قيد الانتظار)'), isoler('−' + S.held))
      : '',
    S.mal ? bilan(L('Retirées par les malus', 'خُصمت بالخصومات'), isoler('−' + S.mal)) : '',
    S.dette ? bilan(L('Dette à rembourser', 'دَين يجب سداده'), S.dette) : '',
    bilan(L('À dépenser', 'يمكنك صرفها'), S.avail, 'tot'),
  ].join('');
  /* les totaux d'abord ; d'où viennent les étoiles se déplie (`ui.gains` : l'enfant dont le détail est ouvert) */
  const totaux = `<ul class="dtb">${reste}</ul>`;
  if (rows)
    return `${totaux}<details class="pick fleche" id="tr-gains" data-gid="${esc(st.gid)}"${ui.gains === st.gid ? ' open' : ''}>
      <summary>${L(`D’où viennent mes étoiles${NB}?`, 'من أين جاءت نجومي؟')}${ic('down')}</summary>
      <ul class="dtl">${rows}</ul></details>`;
  return `<p class="small">${L('Pas encore d’étoile : fais ta première mission !', G('لا نجوم بعد: أنجزي مهمتك الأولى!', 'لا نجوم بعد: أنجز مهمتك الأولى!'))}</p>${totaux}`;
}
export function renderTresor(P) {
  ['tr-o1', 'tr-o2', 'tr-o3'].forEach((id, i) => {
    const b = $('#' + id),
      on = b.dataset.v === ui.tr;
    b.setAttribute('aria-selected', on);
    b.tabIndex = on ? 0 : -1;
    $(`#tr-p${i + 1}`).hidden = !on;
  });
  $('.trs').classList.toggle('court', !!ui.tr);
  renderPieces();
  const S = stars(st, P),
    B = badges(st, P),
    ML = malusList(st.gid),
    /* à 0, les malus ne retirent rien : l'enfant n'en voit aucune trace */
    voit = store.mco.c > 0;
  $('#tr-lead').textContent = L(
    'Gagne des étoiles avec tes missions, puis échange-les contre des récompenses.',
    G('اربحي نجومًا بمهامك، ثم بدّليها بمكافآت.', 'اربح نجومًا بمهامك، ثم بدّلها بمكافآت.'),
  );
  $('#tr-n').textContent = S.avail;
  $('#tr-sub').textContent = S.dette
    ? L(`dette de ${N(S.dette, 'st')}`, `دَين: ${N(S.dette, 'st')}`)
    : L(
        `${pl(S.avail, 'étoile', 'étoiles')} à dépenser` + (S.held ? `, ${S.held} en attente` : ''),
        'نجوم يمكنك صرفها' + (S.held ? `، ${S.held} قيد الانتظار` : ''),
      );
  const pc = possedees(st);
  $('#tr-c').textContent = pc;
  $('#tr-csub').textContent = L(pl(pc, 'pièce d’or', 'pièces d’or'), N(pc, 'pc').replace(/^\d+ /, ''));
  $('.trbig.tma').hidden = !voit;
  $('#tr-m').textContent = S.mal ? isoler('−' + S.mal) : '0';
  $('#tr-msub').textContent = ML.length
    ? L(`${pl(S.mal, 'étoile retirée', 'étoiles retirées')} par les malus`, 'نجوم خُصمت بسبب الخصومات')
    : L('aucun malus, bravo', 'لا خصومات، أحسنت');
  $('#tr-lvl').innerHTML = carteNiveau(S.earned);
  $('#tr-st').innerHTML = colonneEtoiles(P, S);
  $('#tr-earn').innerHTML = isoler(
    `<li><b>+1</b> <span>${L('pour chaque mission faite', 'لكل مهمة منجزة')}</span></li><li><b>+2</b> <span>${L('quand ta fleur du jour fleurit', 'عندما تتفتّح زهرة يومك')}</span></li><li><b>+10</b> <span>${L('pour la récitation de ta sourate', 'لتسميع سورتك')}</span></li><li><b>+?</b> <span>${L('des bonus de Papa ou Maman', 'مكافآت من بابا أو ماما')}</span></li>`,
  );
  if (voit)
    $('#tr-earn').insertAdjacentHTML(
      'beforeend',
      isoler(
        `<li><b>−?</b> <span>${L('quand Papa ou Maman donne un malus', 'عندما يعطيك بابا أو ماما خصمًا')}</span></li>`,
      ),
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
          const dessin = r.ic || ICONE_DE_DEPART[r.k] || 'gift';
          return `<article class="rw${can && !pend ? ' can' : ''}${pend ? ' pnd' : ''}"><div class="rwi">${ill(dessin)}</div><h3>${esc(rwName(r))}</h3><div class="rwc"><span class="cost">${ill('star', 'petit')}${r.c}</span><span class="rwp">${Math.min(S.avail, r.c)}/${r.c}</span></div>${pend ? '' : `<div class="bar"><i style="width:${pct}%"></i></div>`}${act}</article>`;
        })
        .join('')
    : `<p class="small">${L('Papa ou Maman peut ajouter des récompenses dans l’Espace parent.', 'يمكن لبابا أو ماما إضافة مكافآت في ركن الوالدين.')}</p>`;
  $('#tr-got').innerHTML = st.rw.got
    .slice()
    .reverse()
    .map(
      x =>
        `<li>${ill('gift', 'petit')}<span><b>${esc(rwName(x))}</b><small>${L('Obtenue ', 'حصلتُ عليها يوم ')}${esc(dLow(iso(new Date(x.at))))}</small></span></li>`,
    )
    .join('');
  renderMalus(voit ? ML : [], S, voit);
  $('#tr-badges').innerHTML = B.map(
    b =>
      `<div class="bg${b.ok ? ' ok' : ''}">${badge(b, 92)}<b>${esc(b.n)}</b><small>${esc(b.desc)}</small>${b.ok ? '' : `<div class="mini" aria-label="${L(`${b.cur} sur ${b.goal}`, `${b.cur} من ${b.goal}`)}"><i style="width:${Math.round((b.cur / b.goal) * 100)}%"></i></div>`}</div>`,
  ).join('');
}
/* À 0,5, la somme des lignes ne dit pas ce qui est retiré : on le dit. */
const pourMoitie = n =>
  L(
    `Les malus comptent pour moitié${NB}: ${N(n, 'st')} ${pl(n, 'retirée', 'retirées')} en tout.`,
    `تُحسب الخصومات بالنصف: مجموع المخصوم ${N(n, 'st')}.`,
  );
/* La section « Mes malus », absente tant que le coefficient vaut 0. */
function renderMalus(ML, S, voit) {
  $('#tr-mal').closest('section').hidden = !voit;
  if (!voit) {
    $('#tr-mal').innerHTML = '';
    return;
  }
  $('#tr-mal').innerHTML = ML.length
    ? `<ul class="mals">${ML.map(e => `<li class="${e.r ? 'r' : ''}"><span><b>${esc(malName(e))}</b><small>${esc(dLow(e.d))}${e.r ? L(', rattrapé : la moitié est effacée', '، تم تداركه: مُحي نصفه') : ''}</small></span><b class="v">${isoler(`−${mv(e)}`)}</b></li>`).join('')}</ul><p class="small" style="margin-top:10px">${L('Un malus rattrapé (une prière rattrapée, des excuses…) est divisé par deux : parles-en avec Papa ou Maman.', G('الخصم الذي تم تداركه (قضاء صلاة، اعتذار…) يُقسَم على اثنين: تحدثي مع بابا أو ماما.', 'الخصم الذي تم تداركه (قضاء صلاة، اعتذار…) يُقسَم على اثنين: تحدث مع بابا أو ماما.'))}</p>`
    : `<p class="small">${L('Aucun malus : continue comme ça !', G('لا توجد خصومات: واصلي هكذا!', 'لا توجد خصومات: واصل هكذا!'))}</p>`;
  if (store.mco.c < 1 && ML.length)
    $('#tr-mal').insertAdjacentHTML('afterbegin', `<p class="small">${pourMoitie(S.mal)}</p>`);
  if (S.dette)
    $('#tr-mal').insertAdjacentHTML(
      'afterbegin',
      `<p class="dette">${L(`Tu as une dette de ${N(S.dette, 'st')} : les prochaines étoiles que tu gagneras la rembourseront. Si Papa ou Maman supprime le malus, elle disparaît.`, `عليك دَين قدره ${N(S.dette, 'st')}: النجوم التي ستربحها لاحقًا ستسدّده. وإذا حذف بابا أو ماما الخصم فإنه يزول.`)}</p>`,
    );
}
