/* L'écran « Effacement des données » (docs/securite/conception-effacement.md). Il ne fait que lire la réponse de
   public.suivi_effacement() : des nombres et des dates, jamais un prénom, un e-mail ni un identifiant. */
import {iso} from '../core/dates.js';
import {NB, esc} from '../core/texte.js';
import {dLow, fmt, hm} from '../i18n/dates.js';
import {L} from '../i18n/langue.js';
import {N} from '../i18n/nombres.js';

const PASSAGES_MONTRES = 7;
const MODES = {
  actif: () => L('Actif : efface chaque nuit', 'مفعّل: يحذف كل ليلة'),
  blanc: () => L('À blanc : compte chaque nuit, sans effacer', 'تجربة: يعدّ كل ليلة دون حذف'),
  arret: () => L('Arrêté : rien n’est effacé', 'متوقف: لا يُحذف شيء'),
};
const TYPES = {
  familles: () => L('Retraits d’accord', 'سحب الموافقة'),
  demandes: () => L('Réponses', 'الردود'),
  comptes: () => L('Comptes jamais confirmés', 'حسابات لم تُؤكَّد'),
  codes: () => L('Codes périmés', 'رموز منتهية الصلاحية'),
  passage: () => L('Garde-fou', 'حد الأمان'),
};
const jour = d => fmt(d, {day: 'numeric', month: 'long'});
const moment = t => `${dLow(iso(new Date(t)))}${L(', ', '، ')}${hm(t)}`;
const nomDuType = j => TYPES[j.type]?.() || esc(j.type);

/* Ce qui ne va pas, une phrase par raison. L'état lui-même vient de la base : le même mot que pour le veilleur. */
function raisons(s, dernieres) {
  const dites = [];
  if (s.mode === 'arret')
    dites.push(L('La tâche est arrêtée : rien n’est effacé.', 'المهمة متوقفة: لا يُحذف شيء.'));
  if (s.retard)
    dites.push(L('Aucun passage depuis plus de 26 heures.', 'لم تعمل المهمة منذ أكثر من 26 ساعة.'));
  for (const j of dernieres) {
    const [f, c, type] = [Number(j.familles), Number(j.lignes), nomDuType(j)];
    if (j.etat === 'bloque')
      dites.push(
        L(
          `Bloqué : trop d’un coup (familles : ${f}, comptes : ${c}). Rien n’a été effacé, d’aucun type.`,
          `توقّف الحذف: العدد كبير دفعة واحدة (العائلات: ${f}، الحسابات: ${c}). لم يُحذف شيء من أي نوع.`,
        ),
      );
    if (j.etat === 'erreur')
      dites.push(
        L(`Erreur : ${type}. Rien de ce type n’a été effacé.`, `خطأ: ${type}. لم يُحذف شيء من هذا النوع.`),
      );
  }
  const n = Number(s.depassees);
  if (n)
    dites.push(
      L(
        `${N(n, 'fa')} ${n > 1 ? 'attendent' : 'attend'} depuis trop longtemps.`,
        `${N(n, 'fa')} في الانتظار منذ مدة أطول من اللازم.`,
      ),
    );
  return dites;
}

function etat(s, dernieres) {
  if (s.etat === 'ok') return `<p id="etat" class="info">✔ ${L('Rien à signaler', 'كل شيء على ما يرام')}</p>`;
  const quoiFaire = L(
    `Quoi faire${NB}: guide «${NB}Mise en production${NB}», partie «${NB}Migration 16${NB}».`,
    'ما العمل: دليل النشر، قسم الترحيل رقم 16.',
  );
  return `<div id="etat" class="alerte"><b>⚠ ${L('À regarder', 'يحتاج إلى مراجعة')}</b>
    <ul>${raisons(s, dernieres)
      .map(r => `<li>${r}</li>`)
      .join('')}</ul><p>${quoiFaire}</p></div>`;
}

const attente = s => `<section id="attente"><h2>${L('En attente', 'في الانتظار')}</h2>
  ${
    s.attente.length
      ? `<p>${L(
          'Fin du délai de 7 jours, par date. L’effacement a lieu la nuit suivante.',
          'نهاية مهلة 7 أيام حسب التاريخ. يتم الحذف في الليلة التالية.',
        )}</p>
        <ul>${s.attente
          .map(a => `<li>${jour(a.le)}${L(`${NB}: `, ': ')}${N(Number(a.familles), 'fa')}</li>`)
          .join('')}</ul>`
      : `<p>${L('Aucune famille n’attend.', 'لا توجد عائلة في الانتظار.')}</p>`
  }
  ${
    s.mode === 'actif'
      ? ''
      : `<p>${L(`Rien ne sera effacé tant que le mode n’est pas «${NB}Actif${NB}».`, 'لن يُحذف شيء ما لم يكن الوضع «مفعّل».')}</p>`
  }</section>`;

const resultat = j =>
  j.etat === 'erreur'
    ? L('erreur', 'خطأ')
    : j.etat === 'bloque'
      ? L('bloqué', 'موقوف')
      : j.a_blanc
        ? L('compté', 'عُدّ فقط')
        : L('effacé', 'حُذف');
const ligne = j => `<tr><th scope="row">${nomDuType(j)}</th>
  <td>${Number(j.familles)}</td><td>${Number(j.lignes)}</td>
  <td>${resultat(j)}${j.erreur ? ` <code dir="ltr">${esc(j.erreur)}</code>` : ''}</td></tr>`;
function journal(passages) {
  if (!passages.length) return '';
  const titres = [
    L('Type', 'النوع'),
    L('Familles', 'العائلات'),
    L('Lignes', 'الأسطر'),
    L('Résultat', 'النتيجة'),
  ];
  return `<section><h2>${L('Derniers passages', 'آخر المرات')}</h2><table id="journal">
    <thead><tr>${titres.map(t => `<th scope="col">${t}</th>`).join('')}</tr></thead>
    ${passages
      .slice(0, PASSAGES_MONTRES)
      .map(
        ([le, lignes]) => `<tbody><tr><th scope="rowgroup" colspan="4">${moment(le)}</th></tr>
        ${lignes.map(ligne).join('')}</tbody>`,
      )
      .join('')}</table></section>`;
}

export function ecranEffacement(s) {
  /* du plus récent au plus ancien, comme la base les rend */
  const passages = Object.entries(Object.groupBy(s.journal, j => j.passage_le));
  const dernier = s.dernier ? moment(s.dernier) : L('aucun', 'لا يوجد');
  return `<p id="mode"><b>${MODES[s.mode]?.() || esc(s.mode)}</b></p>
    <p id="dernier">${L(`Dernier passage${NB}: `, 'آخر مرة: ')}${dernier}</p>
    ${etat(s, passages[0]?.[1] || [])}
    ${attente(s)}
    ${journal(passages)}
    <button type="button" data-act="retour">${L('Retour aux décors', 'العودة إلى الزينة')}</button>`;
}
