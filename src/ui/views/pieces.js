/* Pièces d'or et bonnes actions : écran de l'enfant (Étoiles) et cartes de l'espace parent. */
import {PIECES_PAR_ETOILE as TAUX, MAX_BA, MAX_HA} from '../../data/programme.js';
import {iso, today} from '../../core/dates.js';
import {G, L, isoler} from '../../i18n/langue.js';
import {N, enPieces} from '../../i18n/nombres.js';
import {dLow} from '../../i18n/dates.js';
import {$} from '../dom.js';
import {st, store} from '../../state/store.js';
import {initial, kidColor, kidName} from '../../state/enfant.js';
import {esc} from '../../core/texte.js';
import {baName, nomAction, rwName} from '../../regles/taches.js';
import {avisTraduction, champsNom} from '../components/champs-nom.js';
import {BA0} from '../../data/bonnes-actions-defaut.js';
import {HA0} from '../../data/habitudes-defaut.js';
import {enAttente} from '../../core/habitudes.js';
import {attentes} from '../../core/declaration.js';
import {mWhat} from '../../regles/libelles.js';
import {ic} from '../icones.js';
import {ill} from '../components/illustrations.js';
import {blocsLibres, libres, piecesHorsListe, possedees, reservees} from '../../core/pieces.js';

const quand = at => dLow(iso(new Date(at)));

/* Écran Étoiles : conversion des pièces (dans « Mes récompenses ») et bonnes actions. */
export function renderPieces() {
  const b = st.ba,
    blocs = blocsLibres(st),
    res = reservees(st);
  const demandes = b.creq
    .map(
      q =>
        `<p class="pend">${L(`En attente de Papa ou Maman : ${N(q.p, 'pc')} contre ${N(q.p / TAUX, 'st')}`, `بانتظار بابا أو ماما: ${N(q.p, 'pc')} مقابل ${N(q.p / TAUX, 'st')}`)}</p><button class="lnk" data-act="pc-cancel" data-id="${esc(q.id)}">${L('Annuler la demande', 'إلغاء الطلب')}</button>`,
    )
    .join('');
  const action =
    blocs > 0
      ? `<button class="btn" data-act="pc-ask" data-b="1">${L(`Convertir ${N(TAUX, 'pc')} en ${N(1, 'st')}`, G(`حوّلي ${N(TAUX, 'pc', 1)} إلى ${N(1, 'st', 1)}`, `حوّل ${N(TAUX, 'pc', 1)} إلى ${N(1, 'st', 1)}`))}</button>` +
        (blocs > 1
          ? `<button class="btn2" data-act="pc-ask" data-b="${blocs}">${L(`Tout convertir : ${N(blocs * TAUX, 'pc')} en ${N(blocs, 'st')}`, G(`حوّلي الكل: ${N(blocs * TAUX, 'pc', 1)} إلى ${N(blocs, 'st', 1)}`, `حوّل الكل: ${N(blocs * TAUX, 'pc', 1)} إلى ${N(blocs, 'st', 1)}`))}</button>`
          : '')
      : `<p class="need">${L(`Encore ${N(TAUX - (libres(st) % TAUX), 'pc')} pour ${N(1, 'st')}`, `بقي ${N(TAUX - (libres(st) % TAUX), 'pc')} للحصول على ${N(1, 'st')}`)}</p>`;
  $('#tr-pc').innerHTML =
    `<div class="pcbox"><div class="pcn">${ill('coin', 'petit')}<b>${possedees(st)}</b><span>${N(possedees(st), 'pc').replace(/^\d+ /, '')}${res ? L(`, dont ${res} en attente`, `، منها ${res} قيد الانتظار`) : ''}</span></div><p class="small">${L(`${N(TAUX, 'pc')} valent ${N(1, 'st')}. Papa ou Maman accepte ta demande.`, `${N(TAUX, 'pc')} تساوي ${N(1, 'st')}. يوافق بابا أو ماما على طلبك.`)}</p>${piecesHorsListe(st) ? `<p class="small">${L(`Dont ${N(piecesHorsListe(st), 'pc')} pour des missions faites hors de la liste du jour.`, `منها ${N(piecesHorsListe(st), 'pc')} لمهام أُنجزت خارج قائمة اليوم.`)}</p>` : ''}${demandes}${action}</div>`;

  const catalogue = b.list
    .map(r => `<button class="chip" data-act="ba-ask" data-id="${esc(r.id)}">${esc(baName(r))}</button>`)
    .join('');
  const attente = b.req
    .filter(q => !q.h)
    .map(
      q =>
        `<li class="pending"><span><b>${esc(nomAction(q))}</b><small>${L('En attente de Papa ou Maman', 'بانتظار بابا أو ماما')}</small></span><button class="lnk" data-act="ba-cancel" data-id="${esc(q.id)}">${L('Annuler', 'إلغاء')}</button></li>`,
    )
    .join('');
  const faites = b.got
    .filter(x => x.n > 0)
    .slice(-6)
    .reverse()
    .map(
      x =>
        `<li>${ill('coin', 'petit')}<span><b>${esc(nomAction(x))}</b><small>${esc(x.jr ? dLow(x.jr) : quand(x.at))}</small></span><b class="gain">${isoler(`+${x.n}`)}</b></li>`,
    )
    .join('');
  $('#tr-ba').innerHTML =
    `<p class="small">${L('Tu as fait une bonne action ? Dis-le : Papa ou Maman la valide et te donne des pièces d’or.', G('هل قمتِ بعمل طيب؟ أخبري بابا أو ماما ليؤكّدا ذلك ويمنحاكِ عملات ذهبية.', 'هل قمتَ بعمل طيب؟ أخبر بابا أو ماما ليؤكّدا ذلك ويمنحاك عملات ذهبية.'))}</p><div class="chips">${catalogue}</div><div class="row"><input class="in" id="ba-t" dir="auto" maxlength="60" autocomplete="off" placeholder="${L('Une autre bonne action…', 'عمل طيب آخر…')}"><button class="addb" data-act="ba-other">${L('Envoyer', 'إرسال')}</button></div>${attente ? `<ul class="got">${attente}</ul>` : ''}${faites ? `<h3 class="h3">${L('Mes dernières bonnes actions', 'آخر أعمالي الطيبة')}</h3><ul class="got">${faites}</ul>` : ''}`;
}

/* Espace parent : ce qui attend une réponse, dans la rubrique concernée et, pour tous les enfants, à l'ouverture.
   Chaque bouton porte son enfant : la réponse ne dépend pas de celui qui est affiché. */
const aValider = (titre, lignes) =>
  lignes ? `<div class="card wide" id="c-pcreq"><h2>${titre}</h2>${lignes}</div>` : '';
const bouton = (k, act, id, texte, plus = '') =>
  `<button class="btn2${plus}" data-act="${act}" data-kid="${esc(k.id)}" data-id="${esc(id)}">${texte}</button>`;
const refuser = (k, act, id) => bouton(k, act, id, L('Refuser', 'رفض'));
const accorder = (k, act, id) => bouton(k, act, id, L('Accorder', 'موافقة'), ' main');
const valide = (k, act, id) => bouton(k, act, id, L('Valider', 'تأكيد'), ' main');
const ligne = (titre, detail, boutons, gain = '') =>
  `<div class="preq"><span><b>${titre}</b><small>${detail}</small></span>${gain && `<em>${gain}</em>`}` +
  `<div class="pbt">${boutons}</div></div>`;
/* « +2 pièces d'or » : le signe reste collé au nombre, de droite à gauche aussi */
const gagne = n => enPieces(n).replace(/^\d+/, x => isoler(`+${x}`));
const depuis = at => {
  const jour = iso(new Date(at)),
    hier = new Date(`${today()}T12:00:00`);
  hier.setDate(hier.getDate() - 1);
  if (jour === today()) return L('aujourd’hui', 'اليوم');
  return jour === iso(hier) ? L('hier', 'أمس') : quand(at);
};
const detail = (sorte, at) => `${sorte} · ${depuis(at)}`;

export const lignesRecompenses = k =>
  k.rw.req
    .map(q =>
      ligne(
        esc(rwName(q)),
        detail(L('Récompense', 'مكافأة'), q.at),
        accorder(k, 'rw-grant', q.id) + refuser(k, 'rw-refuse', q.id),
        N(q.c, 'st'),
      ),
    )
    .join('');
const lignesActions = k =>
  k.ba.req
    .filter(q => !q.h)
    .map(q =>
      ligne(
        esc(baName(q)),
        detail(L('Bonne action', 'عمل طيب'), q.at) + (q.note ? `, ${esc(q.note)}` : ''),
        valide(k, 'ba-valid', q.id) + refuser(k, 'ba-grant', q.id).replace('data-act', 'data-n="0" data-act'),
        gagne(q.c),
      ),
    )
    .join('') +
  k.ba.creq
    .map(q =>
      ligne(
        L(
          `Conversion : ${N(q.p, 'pc')} contre ${N(q.p / TAUX, 'st')}`,
          `تحويل: ${N(q.p, 'pc')} مقابل ${N(q.p / TAUX, 'st')}`,
        ),
        detail(L('Conversion', 'تحويل'), q.at),
        accorder(k, 'pc-grant', q.id) + refuser(k, 'pc-refuse', q.id),
      ),
    )
    .join('');
/* « J'ai récité », dans tous les plans de l'enfant : la récitation tombe souvent le dernier jour d'un plan. */
const lignesRecitations = k =>
  attentes(k)
    .map(v =>
      ligne(
        esc(majuscule(mWhat(v.dem))),
        detail(L('Récitation', 'تسميع'), v.dem.at),
        bouton(k, 'rec-conf', v.s.pid, L('Confirmer', 'تأكيد'), ' main') +
          bouton(k, 'rec-non', v.s.pid, L('Pas encore', 'ليس بعد')),
      ),
    )
    .join('');
const majuscule = s => s.charAt(0).toUpperCase() + s.slice(1);
export const demandesRecitation = () =>
  aValider(L('Récitation à confirmer', 'تسميع بانتظار التأكيد'), lignesRecitations(st));
function lignesHabitudes(k) {
  const hab = enAttente(k);
  /* le dessin d'une habitude cochée : celui du catalogue, s'il existe encore */
  const icone = q => (k.ha.list.find(h => h.id === q.h) || {}).i || '⭐';
  const tout = L(`Valider les ${hab.length} habitudes`, `تأكيد العادات (${hab.length})`);
  return (
    (hab.length > 1 ? bouton(k, 'ha-valid-all', '', tout, ' main') : '') +
    hab
      .map(q =>
        ligne(
          `${esc(icone(q))} ${esc(nomAction(q))}`,
          detail(L('Habitude', 'عادة'), q.at),
          valide(k, 'ha-valid', q.id) + refuser(k, 'ha-refuse', q.id),
          gagne(q.c),
        ),
      )
      .join('')
  );
}
export const demandesActions = () =>
  aValider(L('Pièces d’or à valider', 'عملات ذهبية بانتظار التأكيد'), lignesActions(st));
export const demandesHabitudes = () =>
  aValider(L('Habitudes à valider', 'عادات بانتظار التأكيد'), lignesHabitudes(st));
/* Tout ce qui attend, enfant par enfant. */
export function attendReponse() {
  const enfants = store.kids
    .map(k => {
      const lignes = lignesRecitations(k) + lignesRecompenses(k) + lignesActions(k) + lignesHabitudes(k);
      return (
        lignes &&
        `<div class="card atk"><h3 class="h3" data-av="${esc(initial(k))}" style="--km:${kidColor(k)}">` +
          `<bdi>${esc(kidName(k))}</bdi></h3>${lignes}</div>`
      );
    })
    .join('');
  const n = enfants.split('class="preq"').length - 1,
    titre = L('Attend votre réponse', 'بانتظار ردّكم');
  return enfants && `<div class="atth"><h2>${titre}</h2><b class="cnt">${n}</b></div>${enfants}`;
}

/* Espace parent : les habitudes de chaque jour (nom dans les deux langues, dessin, pièces d'or). */
export function catalogueHabitudes() {
  const rows = st.ha.list
    .map(
      r =>
        `<div class="prw">${champsNom('ha', r, HA0, 60, `hat-${esc(r.id)}`)}<input class="in hai" data-hai="${esc(r.id)}" maxlength="8" value="${esc(r.i)}" aria-label="${L('Dessin (un émoji)', 'الرمز (إيموجي)')}"><div class="stp"><button data-act="ha-c" data-id="${esc(r.id)}" data-v="-1" aria-label="${L('Moins de pièces', 'عملات أقل')}">−</button><output>${r.c}</output><button data-act="ha-c" data-id="${esc(r.id)}" data-v="1" aria-label="${L('Plus de pièces', 'عملات أكثر')}">+</button></div><button class="x" data-act="ha-del" data-id="${esc(r.id)}" aria-label="${L('Supprimer cette habitude', 'حذف هذه العادة')}">${ic('x')}</button></div>`,
    )
    .join('');
  return `<div class="card wide" id="c-ha"><h2>${L('Habitudes du jour', 'عادات اليوم')}</h2><p class="lead2">${L('Votre enfant coche chaque jour ses habitudes ; vous les validez et il reçoit les pièces d’or prévues.', 'يضع طفلكم علامة على عاداته كل يوم، وتؤكدونها فيحصل على العملات الذهبية المقررة.')}</p><p class="small">${L('Les habitudes validées sont comptées avec les bonnes actions. Mettez 0 pour une habitude sans pièce.', 'تُحسب العادات المؤكَّدة مع الأعمال الطيبة. ضعوا 0 لعادة بدون عملات.')}</p>${avisTraduction()}<div class="prws">${rows || `<p class="small">${L('Aucune habitude pour l’instant.', 'لا توجد عادات حاليًا.')}</p>`}</div><button class="btn2 main" data-act="ha-add" ${st.ha.list.length >= MAX_HA ? 'disabled' : ''}>${L('Ajouter une habitude', 'إضافة عادة')}</button>${rows ? `<button class="btn2" data-act="ha-jour">${L('Noter un jour passé', 'تسجيل يوم سابق')}</button>` : ''}</div>`;
}

/* Espace parent : le catalogue des bonnes actions et le solde de l'enfant. */
export function catalogueBonnesActions() {
  const rows = st.ba.list
    .map(
      r =>
        `<div class="prw">${champsNom('ba', r, BA0, 60, `bat-${esc(r.id)}`)}<div class="stp"><button data-act="ba-c" data-id="${esc(r.id)}" data-v="-1" aria-label="${L('Moins de pièces', 'عملات أقل')}">−</button><output>${r.c}</output><button data-act="ba-c" data-id="${esc(r.id)}" data-v="1" aria-label="${L('Plus de pièces', 'عملات أكثر')}">+</button></div><button class="btn2" data-act="ba-give" data-id="${esc(r.id)}">${L('Donner', 'منح')}</button><button class="x" data-act="ba-del" data-id="${esc(r.id)}" aria-label="${L('Supprimer cette bonne action', 'حذف هذا العمل الطيب')}">${ic('x')}</button></div>`,
    )
    .join('');
  return `<div class="card wide" id="c-ba"><h2>${L('Bonnes actions et pièces d’or', 'الأعمال الطيبة والعملات الذهبية')}</h2><p class="lead2">${L(`Votre enfant déclare ses bonnes actions, vous les validez et fixez les pièces d’or. ${N(TAUX, 'pc')} valent ${N(1, 'st')}, sur demande de l’enfant dans l’écran des récompenses.`, `يعلن طفلكم عن أعماله الطيبة، وتؤكدونها وتحددون العملات الذهبية. ${N(TAUX, 'pc')} تساوي ${N(1, 'st')}، بطلب من الطفل في شاشة المكافآت.`)}</p><div class="pfs"><div class="pf"><b>${possedees(st)}</b><span>${L('pièces d’or', 'عملات ذهبية')}</span></div></div><p class="small">${L('Le nombre de pièces à côté de chaque action est la valeur proposée ; vous pouvez la changer à la validation. « Donner » ajoute ces pièces tout de suite.', 'عدد العملات بجانب كل عمل هو القيمة المقترحة، ويمكنكم تغييرها عند التأكيد. «منح» يضيف هذه العملات فورًا.')}</p>${avisTraduction()}<div class="prws">${rows}</div><button class="btn2 main" data-act="ba-add" ${st.ba.list.length >= MAX_BA ? 'disabled' : ''}>${L('Ajouter une bonne action', 'إضافة عمل طيب')}</button></div>`;
}
