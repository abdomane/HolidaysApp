/* Écran Défis. */
import {span, today} from '../../core/dates.js';
import {G, L} from '../../i18n/langue.js';
import {N} from '../../i18n/nombres.js';
import {dLow, hm} from '../../i18n/dates.js';
import {$} from '../dom.js';
import {st} from '../../state/store.js';
import {NB, esc} from '../../core/texte.js';
import {ic} from '../icones.js';
import {
  dStats,
  dfDetail,
  dfTitle,
  enQuantite,
  famKid,
  myDefis,
  pctTxt,
  ranked,
  standings,
  unite,
} from '../../regles/famille.js';
import {SY, liee} from '../../sync/famille.js';
import {ill} from '../components/illustrations.js';

function defiCard(df) {
  const T = today(),
    fin = df.fin,
    left = span(T, df.d2).length - 1,
    me = st.gid;
  const when = fin
    ? L('Terminé', 'انتهى')
    : T < df.d1
      ? L(`Commence ${dLow(df.d1)}`, `يبدأ يوم ${dLow(df.d1)}`)
      : T > df.d2
        ? L('Résultats bientôt', 'النتائج قريبًا')
        : left > 0
          ? L(`Encore ${N(left, 'd')}`, `بقي ${N(left, 'd')}`)
          : L('Dernier jour', 'اليوم الأخير');
  const sub = dfDetail(df),
    u = unite(df),
    score = s => (enQuantite(df) ? N(s.f, u) : pctTxt(s.pct));
  let body = '',
    res = '';
  if (df.ty === 'c') {
    const S = ranked(fin && fin.cl.length ? fin.cl.map(([g, pct, f]) => ({g, pct, f})) : standings(df)),
      top = S.slice(0, 3);
    if (S.length >= 2) {
      const order = top.length === 3 ? [1, 0, 2] : [1, 0];
      body += `<div class="pod" style="grid-template-columns:repeat(${order.length},minmax(0,1fr))">${order
        .map(i => {
          const s = top[i],
            k = famKid(s.g);
          return `<div class="pd p${i + 1}">${i === 0 ? `<span class="crw">${ic('crown')}</span>` : ''}<span class="av" style="--km:${k.c}">${esc(k.i)}</span><b>${esc(k.n)}</b><span>${score(s)}</span><div class="blk">${s.r}</div></div>`;
        })
        .join('')}</div>`;
    }
    body += `<ol class="rks">${S.map(s => {
      const k = famKid(s.g),
        mine = s.g === me;
      return `<li class="rk${mine ? ' me' : ''}"><b class="rn">${s.r}</b><span class="av" style="--km:${k.c}">${esc(k.i)}</span><span class="rnm">${esc(k.n)}<small>${[mine && L('C’est toi', G('هذه أنتِ', 'هذا أنتَ')), !enQuantite(df) && N(s.f, u)].filter(Boolean).join(L(', ', '، '))}</small></span><b class="rp">${score(s)}</b><span class="rbar"><i style="width:${Math.round(s.pct * 100)}%"></i></span></li>`;
    }).join('')}</ol>`;
    if (fin) {
      const w = fin.w.map(g => famKid(g).n),
        iw = fin.w.includes(me);
      res = `<p class="dfr ok">${esc(!w.length ? L('Pas de gagnant cette fois.', 'لا يوجد فائز هذه المرة.') : iw && w.length === 1 ? L(`Bravo, tu as gagné${NB}!`, G('مبروك، فزتِ!', 'مبروك، فزتَ!')) : w.length > 1 ? L(`Égalité${NB}: bravo ${w.join(' et ')}${NB}!`, `تعادل: مبروك ${w.join(' و')}!`) : L(`Bravo ${w[0]}${NB}!`, `مبروك يا ${w[0]}!`))}</p>`;
    }
  } else {
    const fs = df.k.map(g => [g, fin ? (fin.cl.find(c => c[0] === g) || [])[2] || 0 : dStats(g, df).f]),
      tot = fs.reduce((a, x) => a + x[1], 0),
      ok = tot >= df.o;
    body = `<div class="tm"><p class="tmn"><b>${tot}</b>${L(`sur ${N(df.o, u)}`, `من ${N(df.o, u)}`)}</p><div class="bar big"><i style="width:${Math.min(100, Math.round((tot / df.o) * 100))}%"></i></div><div class="tmk">${fs
      .map(([g, f]) => {
        const k = famKid(g);
        return `<span><span class="av" style="--km:${k.c}">${esc(k.i)}</span>${esc(k.n)}${L(' : ', ': ')}${f}</span>`;
      })
      .join('')}</div></div>`;
    res = fin
      ? `<p class="dfr${fin.ok ? ' ok' : ''}">${fin.ok ? L(`Défi réussi, bravo à tous${NB}!`, 'نجح التحدي، أحسنتم جميعًا!') : L(`Pas cette fois${NB}: ${tot} sur ${N(df.o, u)}.`, `ليس هذه المرة: ${tot} من ${df.o}.`)}</p>`
      : ok
        ? `<p class="dfr ok">${L(`Objectif atteint${NB}! Continuez jusqu’au bout.`, 'تحقق الهدف! واصلوا حتى النهاية.')}</p>`
        : `<p class="dfr">${df.m ? L(`Encore ${N(df.o - tot, u)} pour atteindre l’objectif ensemble.`, `بقي ${N(df.o - tot, u)} لتبلغوا الهدف معًا.`) : L(`Encore ${N(df.o - tot, 'f')} à faire fleurir ensemble.`, `بقي ${N(df.o - tot, 'f')} لتتفتح معًا.`)}</p>`;
  }
  const bonus = df.b
    ? df.ty === 'e'
      ? L(`+${df.b} étoiles chacun`, `+${N(df.b, 'st')} لكل واحد`)
      : L(`+${df.b} étoiles pour le gagnant`, `+${N(df.b, 'st')} للفائز`)
    : '';
  const prize =
    df.pr || bonus
      ? `<p class="dfp">${ill('gift', 'petit')}<span>${esc([df.pr, bonus].filter(Boolean).join(L(', ', '، ')))}</span></p>`
      : '';
  return `<article class="dfc${fin ? ' fin' : ''}"><div class="dfh"><span class="ico">${ill('trophy')}</span><div><h2>${esc(dfTitle(df))}</h2><p class="dft">${esc(sub)}</p></div></div><span class="dfw">${esc(when)}</span>${body}${res}${prize}</article>`;
}
export function phraseDefis() {
  $('#df-lead').textContent = myDefis().some(enQuantite)
    ? L('Joue avec tes frères et sœurs.', G('العبي مع إخوتك.', 'العب مع إخوتك.'))
    : L(
        'Joue avec tes frères et sœurs : chacun est jugé sur son propre programme.',
        G('العبي مع إخوتك: كل واحد يُحسب حسب برنامجه.', 'العب مع إخوتك: كل واحد يُحسب حسب برنامجه.'),
      );
}
export function renderDefis() {
  const D = myDefis();
  const fresh = liee()
    ? `<p class="fresh"><span>${SY.ok === false ? L('Pas de connexion : les scores des autres tablettes peuvent être en retard.', 'لا يوجد اتصال: قد تتأخر نتائج اللوحات الأخرى.') : SY.last ? L(`Scores mis à jour à ${hm(SY.last)}`, `آخر تحديث للنتائج: ${hm(SY.last)}`) : ''}</span><button class="lnk" data-act="fam-sync">${L('Actualiser', 'تحديث')}</button></p>`
    : '';
  $('#df-body').innerHTML = `<div class="dfs">${D.map(defiCard).join('')}</div>${fresh}`;
}
