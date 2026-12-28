/* Espace parent : malus, défis, famille. */
import {L, isoler} from '../../i18n/langue.js';
import {avisTraduction, champsNom} from '../components/champs-nom.js';
import {choixCoefficient} from '../components/coefficient.js';
import {MAL0} from '../../data/malus-defaut.js';
import {N} from '../../i18n/nombres.js';
import {dLow, hm} from '../../i18n/dates.js';
import {st, store} from '../../state/store.js';
import {NB, esc} from '../../core/texte.js';
import {ic} from '../icones.js';
import {ui} from '../../state/interface.js';
import {famKid, famKids, malName, malusList, malusRetire, malusSum, mv} from '../../regles/famille.js';
import {SY, liee} from '../../sync/famille.js';
import {OUVERT, suivi} from '../../sync/supabase/suivi.js';

/* Sous l'historique : ce qui est noté, et ce qui est vraiment retiré. */
function totalDesMalus(g) {
  const tot = malusSum(g),
    retire = malusRetire(g),
    c = store.mco.c;
  if (c === 1) return L(`Total${NB}: −${N(tot, 'st')}`, `المجموع: −${N(tot, 'st')}`);
  if (!c)
    return L(
      `Total noté${NB}: ${N(tot, 'st')}. Aucune n’est retirée.`,
      `مجموع المسجَّل: ${N(tot, 'st')}. لا يُخصم منها شيء.`,
    );
  return L(
    `Total noté${NB}: ${N(tot, 'st')}. Retirées${NB}: ${N(retire, 'st')} (la moitié).`,
    `مجموع المسجَّل: ${N(tot, 'st')}. المخصوم منها: ${N(retire, 'st')} (النصف).`,
  );
}
/* Un malus se donne aux enfants de sa famille, jamais à ceux de la grande famille. */
export function malusCard() {
  const fk = famKids().filter(f => f.fa);
  if (!fk.some(f => f.gid === ui.mk)) ui.mk = st.gid;
  const g = ui.mk,
    sel = famKid(g),
    list = malusList(g),
    nm = esc(sel.n);
  const partout = L(
    'Cette liste est la même sur toutes les tablettes reliées et sur le téléphone des parents.',
    'هذه القائمة واحدة على كل اللوحات المرتبطة وعلى هاتف الوالدين.',
  );
  const commune = OUVERT && suivi.etat() ? `<p class="small">${partout}</p>` : '';
  return `<div class="card wide" id="c-malus"><h2>${L('Malus', 'الخصومات')}</h2>
    <p class="lead2">${L('Un malus peut retirer des étoiles, selon le coefficient ci-dessous, jamais des points de compétition. Une fois rattrapé (prière rattrapée, excuses…), il est divisé par deux.', 'قد يُنقص الخصم النجوم، حسب المعامل أدناه، ولا يؤثر أبدًا على نقاط المسابقات. إذا تم تداركه (قضاء الصلاة، الاعتذار…) يُقسَم على اثنين.')}</p>
    ${choixCoefficient({nom: 'mco', valeur: store.mco.c})}
    ${fk.length > 1 ? `<div class="kidrow">${fk.map(f => `<button class="kch${f.gid === g ? ' on' : ''}" data-act="mk" data-g="${f.gid}" style="--km:${f.c}" aria-pressed="${f.gid === g}"><span class="av">${esc(f.i)}</span>${esc(f.n)}</button>`).join('')}</div>` : ''}
    <p class="lab">${L(`Donner un malus à ${nm}`, `إعطاء خصم إلى ${nm}`)}</p>
    <div class="mtl">${store.mty.map(m => `<button class="mtb" data-act="mal-add" data-id="${esc(m.id)}">${esc(malName(m))} <b>${isoler(`−${m.v}`)}</b></button>`).join('')}</div>
    <h3 class="h3">${L(`Historique de ${nm}`, `سجل ${nm}`)}</h3>
    ${list.length ? list.map(e => `<div class="mh"><span><b>${esc(malName(e))}</b><small>${esc(dLow(e.d))}${e.r ? L(', rattrapé', '، تم تداركه') : ''}</small></span><b class="mv">${isoler(`−${mv(e)}`)}</b><button class="btn2" data-act="mal-r" data-g="${g}" data-id="${e.id}">${e.r ? L('Annuler le rattrapage', 'إلغاء التدارك') : L('Rattrapé', 'تم تداركه')}</button><button class="x" data-act="mal-del" data-g="${g}" data-id="${e.id}" aria-label="${L('Supprimer ce malus', 'حذف هذا الخصم')}">${ic('x')}</button></div>`).join('') + `<p class="small" style="margin-top:8px">${totalDesMalus(g)}</p>` : `<p class="small">${L('Aucun malus pour l’instant.', 'لا توجد خصومات حاليًا.')}</p>`}
    <details class="pick" id="mt-pick"${ui.mtOpen ? ' open' : ''}><summary>${L('Modifier la liste des malus', 'تعديل قائمة الخصومات')}</summary>${commune}${avisTraduction()}<div class="prws">${store.mty.map(m => `<div class="prw">${champsNom('mt', m, MAL0, 50, `mtt-${esc(m.id)}`)}<div class="stp"><button data-act="mt-v" data-id="${esc(m.id)}" data-v="-1" aria-label="${L('Une étoile de moins', 'نجمة أقل')}" ${m.v <= 1 ? 'disabled' : ''}>−</button><output>${m.v}</output><button data-act="mt-v" data-id="${esc(m.id)}" data-v="1" aria-label="${L('Une étoile de plus', 'نجمة أكثر')}" ${m.v >= 20 ? 'disabled' : ''}>+</button></div><button class="x" data-act="mt-del" data-id="${esc(m.id)}" aria-label="${L('Retirer ce malus de la liste', 'إزالة هذا الخصم من القائمة')}" ${store.mty.length < 2 ? 'disabled' : ''}>${ic('x')}</button></div>`).join('')}</div><button class="btn2" data-act="mt-add">${L('Ajouter un type de malus', 'إضافة نوع خصم')}</button></details></div>`;
}
/* Les enfants que cette tablette voit en ligne. Les tablettes se relient dans la carte « Suivi à distance ». */
export function famCard() {
  if (!OUVERT) return '';
  const titre = `<h2>${L('Défis entre tablettes', 'التحديات بين اللوحات')}</h2>`;
  if (!liee())
    return `<div class="card wide" id="c-fam">${titre}<p class="lead2">${L(
      'Pour un défi entre enfants qui ont chacun leur tablette, reliez chaque tablette avec un code (carte « Suivi à distance »). Pour jouer avec d’autres familles, ouvrez « Groupes » sur votre téléphone.',
      'لتحدٍّ بين أطفال لكل منهم لوحته، اربطوا كل لوحة برمز (بطاقة «المتابعة عن بُعد»). وللعب مع عائلات أخرى، افتحوا «المجموعات» على هاتفكم.',
    )}</p></div>`;
  const ici = new Set(store.kids.map(k => k.gid));
  const enfant = f =>
    `<span class="kch" style="--km:${f.c}"><span class="av">${esc(f.i)}</span>${esc(f.n)}${ici.has(f.gid) ? `<small>${L('sur cette tablette', 'على هذه اللوحة')}</small>` : ''}</span>`;
  const groupe = (nom, enfants) =>
    enfants.length
      ? `<p class="lab">${nom}</p><div class="kidrow">${enfants.map(enfant).join('')}</div>`
      : '';
  const fk = famKids();
  const etat =
    SY.ok === false
      ? `<p class="warn">${L('Pas de connexion pour l’instant : les scores partiront dès le retour d’Internet.', 'لا يوجد اتصال حاليًا: ستُرسَل النتائج عند عودة الإنترنت.')}</p>`
      : `<p class="okm">${SY.last ? L(`Dernière mise à jour à ${hm(SY.last)}.`, `آخر تحديث: ${hm(SY.last)}.`) : L('Mise à jour en cours…', 'جارٍ التحديث…')}</p>`;
  return `<div class="card wide" id="c-fam">${titre}${etat}
    ${groupe(
      L('Votre famille', 'عائلتكم'),
      fk.filter(f => f.fa),
    )}
    ${groupe(
      L('Autres familles', 'عائلات أخرى'),
      fk.filter(f => !f.fa),
    )}
    <button class="btn2" data-act="fam-sync">${L('Synchroniser maintenant', 'مزامنة الآن')}</button></div>`;
}
