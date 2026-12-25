/* « Avant → après » : ce qu'une modification d'un plan ferait perdre, montré avant de l'enregistrer, sur la tablette
   comme sur le téléphone des parents (docs/securite/conception-plans-telephone.md, § 3 et maquette 5). */
import {NB, esc} from '../../core/texte.js';
import {afficher} from '../../core/plans.js';
import {plan} from '../../core/memorisation.js';
import {dShort} from '../../i18n/dates.js';
import {L, avecGenre} from '../../i18n/langue.js';
import {badges} from '../../regles/etoiles.js';

/* Les noms des badges perdus, accordés avec l'enfant concerné (sur le téléphone, ce n'est pas l'enfant affiché). */
function nomsDesBadges(kid, pid, ids) {
  const k = structuredClone(kid);
  afficher(k, pid);
  return avecGenre(k.s.g, () =>
    badges(k, plan(k))
      .filter(b => ids.includes(b.id))
      .map(b => b.n),
  );
}

const LIGNES = [
  ['etoiles', () => L('Étoiles gagnées', 'النجوم المكتسبة')],
  ['pieces', () => L('Pièces d’or', 'العملات الذهبية')],
  ['journees', () => L('Journées complètes', 'الأيام المكتملة')],
];

/* r : le résultat de core/apercu-plan.js ; confirmer : les attributs du bouton qui enregistre quand même ;
   envoi : sur le téléphone, la date du dernier envoi de la tablette. */
export function feuilleApercu(kid, pid, r, {confirmer, envoi = ''}) {
  const moinsDEtoiles = r.apres.etoiles < r.avant.etoiles;
  const titre = moinsDEtoiles
    ? L('Ce changement retire des étoiles', 'هذا التغيير ينقص النجوم')
    : L('Ce changement retire ce qui était gagné', 'هذا التغيير ينقص ما تم كسبه');
  const passe = r.passe
    ? L('Il recalcule aussi les jours passés de ce plan.', 'يعيد أيضًا حساب الأيام الماضية في هذه الخطة.')
    : L(
        'Il compte dès aujourd’hui. Les jours passés ne changent pas.',
        'يُحتسب ابتداءً من اليوم. لا تتغير الأيام الماضية.',
      );
  const jours = r.recitation?.map(d => dShort(d).toLowerCase()).join(L(' et ', ' و'));
  const point = jours?.endsWith('.') ? '' : '.'; // « 21 déc. » a déjà le sien
  const recitation = jours
    ? ` ${L(`La récitation passe au ${jours}${point}`, `ينتقل التسميع إلى ${jours}${point}`)}`
    : '';
  const ligne = (nom, valeur) => `<li><span>${nom}</span><b>${valeur}</b></li>`;
  const chiffres = LIGNES.filter(([c]) => r.avant[c] !== r.apres[c]).map(([c, nom]) =>
    ligne(
      nom(),
      `${r.avant[c]} ${L('→', '←')} <em class="${r.apres[c] < r.avant[c] ? 'moins' : ''}">${r.apres[c]}</em>`,
    ),
  );
  const noms = r.perdus.length ? nomsDesBadges(kid, pid, r.perdus) : [];
  const perdus = noms.length
    ? ligne(
        noms.length > 1
          ? L('Badges qui disparaissent', 'شارات ستختفي')
          : L('Badge qui disparaît', 'شارة ستختفي'),
        esc(noms.join(L(', ', '، '))),
      )
    : '';
  const date = envoi
    ? `<p class="small">${L(`Calculé avec le dernier envoi de la tablette${NB}: ${envoi}.`, `حُسب من آخر إرسال للوحة: ${envoi}.`)}</p>`
    : '';
  return `<h2 id="sht">${titre}</h2><p class="lead">${passe}${recitation}</p>
    <ul class="apr">${chiffres.join('')}${perdus}</ul>${date}
    <button class="btn" data-act="close">${L('Ne rien changer', 'إبقاء كل شيء')}</button>
    <button class="btn2 main" ${confirmer}>${L('Enregistrer quand même', 'حفظ رغم ذلك')}</button>`;
}
