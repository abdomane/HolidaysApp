/* L'application ouverte deux fois sur la même tablette : seule la dernière fenêtre utilisée écrit (state/store.js).
   Une fenêtre qui reprend la main se recharge : elle repart de ce qui est enregistré, jamais de sa vieille copie. */
import {L} from '../i18n/langue.js';
import {recharger} from './recharger.js';
import {JETON, aLaMain} from '../state/store.js';

/* Les deux fenêtres sont visibles : celle-ci se met en pause, et l'enfant choisit. */
function mettreEnPause() {
  if (document.getElementById('ailleurs')) return;
  const d = document.createElement('dialog');
  d.id = 'ailleurs';
  d.className = 'ailleurs';
  d.setAttribute('aria-labelledby', 'ailleurs-t');
  d.innerHTML = `<p id="ailleurs-t">${L(
    'Zahrati est ouverte dans une autre fenêtre.',
    'زهرتي مفتوحة في نافذة أخرى.',
  )}</p><button type="button" class="btn" data-act="ici">${L('Continuer ici', 'المتابعة هنا')}</button>`;
  d.addEventListener('close', recharger); // la touche Échap
  document.body.append(d);
  if (d.showModal) d.showModal();
  else d.setAttribute('open', ''); // anciens navigateurs
}
export function surveillerFenetres() {
  addEventListener('storage', e => {
    if ((e.key === JETON || e.key === null) && !document.hidden && !aLaMain()) mettreEnPause();
  });
  /* L'enfant revient à cette fenêtre : elle reprend la main sans rien demander. */
  const revenir = () => {
    if (!document.hidden && !aLaMain()) recharger();
  };
  document.addEventListener('visibilitychange', revenir);
  addEventListener('pageshow', e => e.persisted && revenir());
}
/* Une fenêtre ouverte en arrière-plan ne prend pas la main à celle que l'enfant utilise : elle attend d'être vue. */
export function quandVisible(suite) {
  if (!document.hidden) return suite();
  const voir = () => {
    if (document.hidden) return;
    document.removeEventListener('visibilitychange', voir);
    suite();
  };
  document.addEventListener('visibilitychange', voir);
}
