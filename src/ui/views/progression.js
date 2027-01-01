/* Repères pour l'enfant : la carte « à faire maintenant », la série de jours et le niveau. Affichage seulement. */
import {add} from '../../core/dates.js';
import {ETOILES_PAR_NIVEAU, niveau, serie} from '../../core/progression.js';
import {G, L} from '../../i18n/langue.js';
import {N} from '../../i18n/nombres.js';
import {dayStat} from '../../core/memorisation.js';
import {st} from '../../state/store.js';
import {esc} from '../../core/texte.js';
import {NAMEX} from '../../regles/libelles.js';
import {tIcon} from '../../regles/taches.js';
import {ic} from '../icones.js';
import {ill} from '../components/illustrations.js';

const NIVEAUX = [
  ['Graine', 'بذرة'],
  ['Pousse', 'برعم'],
  ['Fleur', 'زهرة'],
  ['Étoile', 'نجمة'],
  ['Super étoile', 'نجمة ساطعة'],
  ['Étoile d’or', 'نجمة ذهبية'],
];
export function nomDuNiveau(n) {
  const [fr, ar] = NIVEAUX[Math.min(n, NIVEAUX.length) - 1];
  return L(fr, ar);
}

/* La série de journées complètes, selon le plan affiché. */
export function serieDuJour(P, T) {
  return serie(d => P.all.includes(d) && dayStat(st, d, P).full, T, P.all[0] || add(T, 1));
}

/* Entre l'en-tête et les missions : la prochaine mission à faire, ou les félicitations si tout est fait. */
export function carteFocus(ds, P, T, enAttente) {
  const serieN = serieDuJour(P, T),
    flamme = serieN
      ? `<span class="serie" title="${L('Journées complètes d’affilée', 'أيام مكتملة متتالية')}">${ill('flame', 'petit')}${L(`Série de ${N(serieN, 'd')}`, `سلسلة من ${N(serieN, 'd', 1)}`)}</span>`
      : '';
  if (!ds.req.length) return '';
  const suivante = ds.req.find(id => !ds.done.includes(id) && !(enAttente && id === 'h'));
  if (!suivante && enAttente) return ''; // il ne manque que la réponse du parent
  if (!suivante)
    return `<div class="focus fete">${ill('owl-fete', 'fh')}<div class="fx"><b>${L('Bravo ! Toutes tes missions sont faites.', G('أحسنتِ! أنجزتِ كل مهامك.', 'أحسنتَ! أنجزتَ كل مهامك.'))}</b>${flamme}</div></div>`;
  return `<div class="focus">${ill('owl', 'fh')}<div class="fx"><small>${L('À faire maintenant', 'المهمة التالية')}</small><b>${esc(NAMEX(suivante))}</b>${flamme}</div><button class="fgo" data-act="pan-go" data-id="${esc(suivante)}" aria-label="${L('Aller à', 'الانتقال إلى')} ${esc(NAMEX(suivante))}">${ic(tIcon(suivante))}<span>${L('J’y vais !', 'هيّا بنا!')}</span></button></div>`;
}

/* Écran Résultats : le niveau, selon les étoiles gagnées en tout. */
export function carteNiveau(gagnees) {
  const nv = niveau(gagnees),
    reste = nv.palier - nv.dans;
  return `<div class="lvl">${ill('owl-fete', 'lh')}<div class="lx"><small>${L(`Niveau ${nv.n}`, `المستوى ${nv.n}`)}</small><b>${esc(nomDuNiveau(nv.n))}</b><div class="lb" role="progressbar" aria-valuemin="0" aria-valuemax="${ETOILES_PAR_NIVEAU}" aria-valuenow="${nv.dans}"><i style="width:${Math.round((nv.dans / nv.palier) * 100)}%"></i></div><span>${L(`Encore ${N(reste, 'st')} pour le niveau ${nv.n + 1}`, `بقي ${N(reste, 'st')} للمستوى ${nv.n + 1}`)}</span></div></div>`;
}
