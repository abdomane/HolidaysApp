/* Le téléphone du parent : un enfant. Son résumé, ce qui attend une réponse, et ses rubriques. */
import {PIECES_PAR_ETOILE} from '../../data/programme.js';
import {today} from '../../core/dates.js';
import {enAttente} from '../../core/habitudes.js';
import {NB, esc} from '../../core/texte.js';
import {dShort} from '../../i18n/dates.js';
import {L, isoler} from '../../i18n/langue.js';
import {N, enPieces} from '../../i18n/nombres.js';
import {baName, haName, rwName, sName, tName} from '../../regles/taches.js';
import {kidColor} from '../../state/enfant.js';
import {ui} from '../../state/interface.js';
import {ill} from '../components/illustrations.js';
import {ic} from '../icones.js';
import {carteBilan, malusDe} from './bilan.js';
import {nomDuPlan} from './parent-plans.js';
import {comptePlans, listePlans, pagePlan} from './suivi-plans.js';
import {quand} from './parent-suivi.js';
import {jourCourt} from './suivi-dates.js';
import {aRecharger, catalogue, compte, rechargez} from './suivi-listes.js';
import {nomRetenu} from './suivi-noms.js';

const UN_JOUR = 24 * 3600 * 1000;
const MAX_ATTENTES = 6;

/* ——— Le résumé ——— */

const barre = (n, total) => `<div class="hbar"><i style="width:${Math.round((n / total) * 100)}%"></i></div>`;
const titre = (texte, n, total) =>
  `<h3 class="sft"><span>${texte}</span>${total ? `<b dir="ltr">${n}/${total}</b>` : ''}</h3>`;

export const envoiVieux = ({le, relie}) => !relie || Date.now() - new Date(le) > UN_JOUR;
export const etatTablette = relie =>
  relie ? L('Tablette reliée', 'اللوحة مرتبطة') : L('Tablette retirée', 'أُزيلت اللوحة');
export function envoi(e) {
  const etat = e.relie
    ? etatTablette(true)
    : L('Tablette retirée : ces données ne changent plus', 'أُزيلت اللوحة: لم تعد هذه البيانات تتغير');
  const dernier = L(`Dernier envoi${NB}: `, 'آخر إرسال: ') + esc(quand(e.le));
  return `<p class="sfe${envoiVieux(e) ? ' vieux' : ''}"><b>${etat}</b><br>${dernier}</p>`;
}
function chiffres({etoiles, pieces}) {
  const dette = etoiles.dette
    ? `<p class="small">${L(`Dette de ${N(etoiles.dette, 'st')}`, `دَين: ${N(etoiles.dette, 'st')}`)}</p>`
    : '';
  return `<div class="sfn">
    <div>${ill('star')}<b>${etoiles.avail}</b><span>${L('Étoiles disponibles', 'النجوم المتاحة')}</span></div>
    <div>${ill('coin')}<b>${pieces}</b><span>${L('Pièces d’or', 'العملات الذهبية')}</span></div></div>${dette}`;
}

/* ——— Ce qui attend une réponse ——— */

/* type de demande → [genre, nom, valeur] */
const ATTENTES = {
  habitude: q => [
    q.jr && q.jr !== today()
      ? L(`Habitude du ${dShort(q.jr).toLowerCase()}`, `عادة يوم ${dShort(q.jr)}`)
      : L('Habitude', 'عادة'),
    haName(q),
    q.c ? isoler(`+${N(q.c, 'pc')}`) : enPieces(0),
  ],
  action: q => [L('Bonne action', 'عمل طيب'), baName(q), isoler(`+${N(q.c, 'pc')}`)],
  conversion: q => [L('Conversion', 'تحويل'), N(q.p, 'pc'), isoler(`+${N(q.p / PIECES_PAR_ETOILE, 'st')}`)],
  recompense: q => [L('Récompense', 'مكافأة'), rwName(q), N(q.c, 'st')],
};
const reponsesDe = gid => ui.fa.lu.demandes.filter(d => d.enfant_gid === gid);
/* Les habitudes d'un enfant auxquelles aucun parent n'a encore répondu. */
export function sansReponse({gid, kid}) {
  const repondues = reponsesDe(gid).map(d => d.cible_id);
  return enAttente(kid).filter(q => !repondues.includes(q.id));
}
/* Combien de demandes attendent encore un parent : rien pour une tablette retirée, qui ne lira aucune réponse. */
export function enAttenteDe(e, liste) {
  if (!e.relie) return 0;
  const repondues = reponsesDe(e.gid).map(d => d.cible_id);
  return liste.filter(x => !repondues.includes(x.cible)).length;
}
/* Le temps d'un envoi, la demande est retenue avec la décision choisie : l'écran peut se redessiner entre-temps.
   `cible` vide : « tout valider ». */
export const cleEnvoi = (gid, type, cible) => `${gid} ${type} ${cible}`;
export const EN_ENVOI = () => L('Envoi…', 'جارٍ الإرسال…');
/* Les attributs du bouton qui envoie une réponse. */
export const reponse = (gid, type, cible, decision) =>
  `data-act="fa-rep" data-gid="${esc(gid)}" data-type="${type}" data-id="${esc(cible)}" data-v="${decision}"`;
function boutonsReponse(gid, type, cible, nom) {
  const envoi = ui.fa.envois.get(cleEnvoi(gid, type, cible));
  const bouton = (attributs, mot, decision, classe) => {
    const texte = envoi === decision ? EN_ENVOI() : mot;
    return `<button class="btn2${classe}" ${attributs}${envoi ? ' disabled' : ''}
      aria-label="${esc(L(`${texte}${NB}: ${nom}`, `${texte}: ${nom}`))}">${texte}</button>`;
  };
  /* une bonne action demande d'abord combien de pièces, une récompense une confirmation */
  const avant = {action: 'fa-pieces', recompense: 'fa-rec'}[type];
  const accepter = avant
    ? `data-act="${avant}" data-gid="${esc(gid)}" data-id="${esc(cible)}"`
    : reponse(gid, type, cible, 'accepter');
  const accorde = type === 'conversion' || type === 'recompense';
  const oui = accorde ? L('Accorder', 'قبول') : L('Valider', 'تأكيد');
  return `<div class="sfr">${bouton(accepter, oui, 'accepter', ' main')}
    ${bouton(reponse(gid, type, cible, 'refuser'), L('Refuser', 'رفض'), 'refuser', '')}</div>`;
}
/* « عادة » et « مكافأة » sont féminins en arabe, « عمل » et « تحويل » masculins. */
const ENVOYEE = {
  habitude: {
    accepter: () => L('Validée, en attente de la tablette', 'مؤكَّدة، بانتظار اللوحة'),
    refuser: () => L('Refusée, en attente de la tablette', 'مرفوضة، بانتظار اللوحة'),
  },
  action: {
    accepter: () => L('Validée, en attente de la tablette', 'مؤكَّد، بانتظار اللوحة'),
    refuser: () => L('Refusée, en attente de la tablette', 'مرفوض، بانتظار اللوحة'),
  },
  conversion: {
    accepter: () => L('Accordée, en attente de la tablette', 'مقبول، بانتظار اللوحة'),
    refuser: () => L('Refusée, en attente de la tablette', 'مرفوض، بانتظار اللوحة'),
  },
  recompense: {
    accepter: () => L('Accordée, en attente de la tablette', 'مقبولة، بانتظار اللوحة'),
    refuser: () => L('Refusée, en attente de la tablette', 'مرفوضة، بانتظار اللوحة'),
  },
};
/* Une tablette pas encore rechargée répondrait « impossible » à un type qu'elle ne connaît pas. */
const repondable = (e, type) => type in ENVOYEE && e.reponses.includes(type);
const reponseEnvoyee = ({id, type, decision}) =>
  `<div class="sfr env"><em class="${decision}">${ENVOYEE[type][decision]()}</em>
    <button class="btn2" data-act="fa-annul" data-id="${esc(id)}">${L('Annuler', 'إلغاء')}</button></div>`;
/* Une tablette retirée ne lira plus aucune réponse : ses lignes restent sans bouton. */
function ligneAttente(e, {type, cible, ligne}) {
  const {gid, relie} = e;
  const envoyee = reponsesDe(gid).find(d => d.type === type && d.cible_id === cible);
  const [genre, nom, valeur] = ATTENTES[type](envoyee?.pieces ? {...ligne, c: envoyee.pieces} : ligne);
  let suite = '';
  if (envoyee) suite = reponseEnvoyee(envoyee);
  else if (repondable(e, type)) suite = boutonsReponse(gid, type, cible, nom);
  return `<li data-type="${type}" data-cible="${esc(cible)}">
    <span><small>${genre}</small>${esc(nom)}</span><b>${valeur}</b>${relie ? suite : ''}</li>`;
}
function aValider(e, liste) {
  if (!liste.length) return '';
  const iciAussi = liste.filter(x => repondable(e, x.type));
  const surTablette = liste.filter(x => !repondable(e, x.type));
  const montrees = [...iciAussi, ...surTablette.slice(0, MAX_ATTENTES)];
  const n = liste.length - montrees.length;
  const attendues = enAttenteDe({...e, relie: true}, liste);
  const libres = liste.some(x => x.type === 'habitude') ? sansReponse(e).length : 0;
  const nom = attendues ? L('Attend votre réponse', 'بانتظار ردّكم') : L('Réponses envoyées', 'ردود مُرسَلة');
  const tout = ui.fa.envois.has(cleEnvoi(e.gid, 'habitude', ''));
  const toutes = tout ? EN_ENVOI() : L(`Valider les ${libres} habitudes`, `تأكيد العادات (${libres})`);
  const note = L(
    `Récompenses${NB}: répondez sur la tablette, ou rechargez-la pour répondre d’ici.`,
    'المكافآت: يكون الردّ على اللوحة، أو أعيدوا تحميلها للردّ من هنا.',
  );
  return `<section class="sfa"><h3 class="sft"><span>${nom}</span>${attendues ? `<b>${attendues}</b>` : ''}</h3>
    ${e.relie && libres > 1 ? `<button class="btn2 main" ${reponse(e.gid, 'habitude', '', 'accepter')}${tout ? ' disabled' : ''}>${toutes}</button>` : ''}
    <ul>${montrees.map(x => ligneAttente(e, x)).join('')}</ul>
    ${n > 0 ? `<p class="small">${L(`Et ${n} de plus.`, `و${n} غيرها.`)}</p>` : ''}
    ${e.relie && surTablette.length ? `<p class="small">${note}</p>` : ''}</section>`;
}
/* Ce que la fenêtre demande avant d'accorder une récompense. */
export function avantAccord(gid, q) {
  const nom = rwName(q);
  const texte = L(
    `Cette demande a déjà réservé ${N(q.c, 'st')}. La tablette les retirera quand elle recevra votre réponse.`,
    `النجوم المحجوزة لهذا الطلب: ${N(q.c, 'st')}. ستخصمها اللوحة عند وصول ردّكم.`,
  );
  return `<h2 id="sht">${esc(L(`Accorder «${NB}${nom}${NB}»${NB}?`, `قبول «${nom}»؟`))}</h2><p class="lead">${texte}</p>
    <button class="btn" ${reponse(gid, 'recompense', q.id, 'accepter')}>${L('Accorder', 'قبول')}</button>
    <button class="lnk" data-act="close">${L('Annuler', 'إلغاء')}</button>`;
}

/* Les récompenses auxquelles la tablette a appliqué une réponse, pendant 7 jours. Une demande refusée quitte la
   copie : seul le téléphone qui a répondu en retient le nom. */
function traces(e) {
  return ui.fa.lu.traces
    .filter(t => t.enfant_gid === e.gid)
    .map(({id, decision, cible_id: cible, traitee_le: le}) => {
      const oui = decision === 'accepter';
      const q = oui ? e.kid.rw.got.find(x => x.id === cible) : nomRetenu(id);
      const nom = q ? rwName(q) : L('Récompense', 'مكافأة');
      const date = jourCourt(le);
      const etat = oui
        ? L(`Accordée le ${date}`, `مقبولة بتاريخ ${date}`)
        : L(`Refusée le ${date}`, `مرفوضة بتاريخ ${date}`);
      return `<li class="${decision}">${ic(oui ? 'check' : 'x')}<span><b>${esc(nom)}</b> · ${etat}
        <small>${L('La tablette a appliqué votre réponse.', 'طبّقت اللوحة ردّكم.')}</small></span></li>`;
    })
    .join('');
}

/* ——— Aujourd'hui ——— */

const faitOuPas = fait => (fait ? L('Fait', 'تمّ') : L('Pas encore', 'ليس بعد'));
/* classe : 'fait' (coche verte), 'attend' (horloge : un parent ou la tablette doit encore agir) ou rien. */
const SYMBOLES = {fait: 'check', attend: 'clock'};
const ligneDuJour = (nom, classe, note = faitOuPas(classe)) =>
  `<li class="${classe}"><i aria-hidden="true">${classe ? ic(SYMBOLES[classe]) : ''}</i>
    <span>${esc(nom)}</span><small>${note}</small></li>`;

function missions(k, r) {
  if (r.statut !== 'cours') return '';
  const nom = L('Missions du jour', 'مهام اليوم');
  if (!r.missions.length)
    return `${titre(nom)}<p class="small">${L('Rien de prévu aujourd’hui.', 'لا شيء مقرّر اليوم.')}</p>`;
  const faites = r.missions.filter(m => m.fait).length;
  return `${titre(nom, faites, r.missions.length)}${barre(faites, r.missions.length)}
    <ul class="sfl">${r.missions.map(m => ligneDuJour(tName(m.id, k), m.fait ? 'fait' : '')).join('')}</ul>`;
}
/* Une habitude cochée attend la réponse du parent, puis que la tablette l'applique. */
function habitudeDuJour(e, {habitude: h, etat}) {
  if (etat !== 'attente')
    return etat ? ligneDuJour(haName(h), 'fait', L('Validée', 'مؤكَّدة')) : ligneDuJour(haName(h), '');
  const q = enAttente(e.kid).find(x => x.h === h.id && x.jr === today());
  const envoyee = reponsesDe(e.gid).find(d => d.type === 'habitude' && d.cible_id === q.id);
  const note = envoyee ? ENVOYEE.habitude[envoyee.decision]() : L('À valider', 'بانتظار التأكيد');
  return ligneDuJour(haName(h), 'attend', note);
}
function habitudes(e, {habitudes: liste}) {
  if (!liste.length) return '';
  const cochees = liste.filter(h => h.etat).length;
  const aRepondre = e.relie && repondable(e, 'habitude') && sansReponse(e).some(q => q.jr === today());
  return `${titre(L('Habitudes du jour', 'عادات اليوم'), cochees, liste.length)}${barre(cochees, liste.length)}
    <ul class="sfl">${liste.map(h => habitudeDuJour(e, h)).join('')}</ul>
    ${aRepondre ? `<button class="btn2 main" data-act="fa-rub" data-v="habitudes">${L('Répondre', 'الردّ')}</button>` : ''}`;
}
function planEnCours(k, {statut, plan: p}) {
  const nom = {
    cours: () => L('Plan en cours', 'الخطة الحالية'),
    venir: () => L('Prochain plan', 'الخطة القادمة'),
    fini: () => L('Dernier plan, terminé', 'آخر خطة، منتهية'),
  }[statut]();
  const [a, b] = [k.s.start, k.s.end].map(d => dShort(d).toLowerCase());
  const rang =
    statut === 'cours' ? L(`, jour ${p.rang} sur ${p.jours}`, `، اليوم ${p.rang} من ${p.jours}`) : '';
  const lignes = [
    L(`Du ${a} au ${b}`, `من ${a} إلى ${b}`) + rang,
    L(`Journées complètes${NB}: ${p.fleurs}`, `الأيام المكتملة: ${p.fleurs}`),
  ];
  if (p.versets) {
    const sourate = sName(k.s.mem.n);
    lignes.push(
      L(
        `Sourate ${sourate}${NB}: ${p.appris} sur ${N(p.versets, 'v')}`,
        `سورة ${sourate}: ${p.appris} من ${N(p.versets, 'v', 1)}`,
      ),
    );
  }
  return `${titre(nom)}<p class="sfp"><b>${esc(nomDuPlan(k, 0))}</b><br>${lignes.map(esc).join('<br>')}</p>`;
}

/* ——— Les rubriques ——— */

/* Le plan raconté est celui d'« Aujourd'hui » : en cours, à venir ou le dernier. */
function bilanDe({gid, kid, malus}) {
  const [a, b] = [kid.s.start, kid.s.end].map(d => dShort(d).toLowerCase());
  const periode = L(`du ${a} au ${b}`, `من ${a} إلى ${b}`);
  return carteBilan(kid, {
    malus: malusDe({gid, malus}),
    classe: 'card sf',
    attrs: `data-bilan="${esc(gid)}"`,
    sous: `<p class="small">${esc(`${nomDuPlan(kid, 0)} · ${periode}`)}</p>`,
  });
}

/* types : les demandes traitées dans la rubrique ; genre : la liste qu'elle montre. */
export const RUBRIQUES = {
  recompenses: {
    ic: 'gift',
    nom: () => L('Récompenses', 'المكافآت'),
    types: ['recompense'],
    genre: 'recompense',
  },
  habitudes: {ic: 'check', nom: () => L('Habitudes', 'العادات'), types: ['habitude'], genre: 'habitude'},
  actions: {
    ic: 'heart',
    nom: () => L('Bonnes actions', 'الأعمال الطيبة'),
    types: ['action', 'conversion'],
    genre: 'bonne_action',
  },
  malus: {ic: 'moins', nom: () => L('Malus', 'الخصومات'), types: [], genre: 'motif'},
  plans: {ic: 'cal', nom: () => L('Plans et programme', 'الخطط والبرنامج'), types: []},
  jour: {ic: 'flower', nom: () => L('Aujourd’hui', 'اليوم')},
  bilan: {ic: 'book', nom: () => L('Bilan', 'الحصيلة')},
};
const BIENTOT = [['trophy', () => L('Donner un malus, défis', 'إعطاء خصم والتحديات')]];

/* Le haut du menu d'un enfant : ses chiffres, sa tablette et tout ce qui attend une réponse. */
export const resumeEnfant = ({e, r}) =>
  `<article class="card sf" data-gid="${esc(e.gid)}" style="--km:${kidColor(e.kid)}">
    ${chiffres(r)}${envoi(e)}${aValider(e, r.attentes)}</article>`;

export function menuEnfant({e, r}, courante = '') {
  const ligne = (id, detail) => {
    const {ic: icone, nom} = RUBRIQUES[id];
    return `<button data-act="fa-rub" data-v="${id}" ${id === courante ? 'aria-current="page"' : ''}>
      <i class="sfi" aria-hidden="true">${ic(icone)}</i><span>${nom()}<small>${detail}</small></span>${ic('right')}</button>`;
  };
  const liste = id => {
    const {types, genre} = RUBRIQUES[id];
    const attend = enAttenteDe(
      e,
      r.attentes.filter(x => types.includes(x.type)),
    );
    const total = compte(e, genre);
    return ligne(
      id,
      attend ? `<em>${L(`${attend} en attente`, `${attend} بانتظار الردّ`)}</em> · ${total}` : total,
    );
  };
  const groupe = (nom, contenu) => `<h2 class="sfg">${nom}</h2><div class="sfm">${contenu}</div>`;
  const grise = ([icone, nom]) =>
    `<p><i class="sfi" aria-hidden="true">${ic(icone)}</i><span>${nom()}</span></p>`;
  const jour = L('Missions, habitudes, plan en cours', 'المهام والعادات والخطة الحالية');
  const listes =
    ligne('plans', comptePlans(e)) + ['recompenses', 'habitudes', 'actions', 'malus'].map(liste).join('');
  const fait = L('Ce qui a été fait, à copier', 'ما تم إنجازه، للنسخ');
  return `<nav class="sfnav" aria-label="${L('Rubriques', 'الأقسام')}">
    ${aRecharger(e) ? rechargez() : ''}${groupe(L('Réglages de l’enfant', 'إعدادات الطفل'), listes)}
    ${groupe(L('Suivi', 'المتابعة'), ligne('jour', jour) + ligne('bilan', fait))}</nav>
    <div class="sfnav bientot">${groupe(L('Bientôt', 'قريبًا'), BIENTOT.map(grise).join(''))}</div>
    <button class="btn2 danger" data-act="fa-effacer" data-gid="${esc(e.gid)}">${L('Supprimer ses données en ligne', 'حذف بيانات الطفل من الإنترنت')}</button>`;
}

const ouvrirPlanDe = pid => `data-act="fa-plan" data-pid="${esc(pid)}"`;
/* pid : le plan ouvert dans « Plans et programme » ; un plan qui n'existe plus ramène à la liste. */
export function rubrique({e, r}, id, pid = '') {
  if (id === 'bilan') return bilanDe(e);
  if (id === 'plans')
    return `<div class="sfrub">${(pid && pagePlan(e, pid)) || listePlans(e, ouvrirPlanDe)}</div>`;
  if (id === 'jour')
    return `<article class="card sf jour">${missions(e.kid, r)}${habitudes(e, r)}${planEnCours(e.kid, r)}</article>`;
  const demandes = aValider(
    e,
    r.attentes.filter(x => RUBRIQUES[id].types.includes(x.type)),
  );
  const suivi = id === 'recompenses' ? traces(e) : '';
  const haut = `${demandes}${suivi ? `<ul class="sftr">${suivi}</ul>` : ''}`;
  return `<div class="sfrub${haut ? ' deux' : ''}">${haut ? `<div class="sf">${haut}</div>` : ''}
    ${catalogue(e, RUBRIQUES[id].genre)}</div>`;
}
