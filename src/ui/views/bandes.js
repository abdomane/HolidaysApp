/* La bande du haut : la même hauteur sur toutes les pages de l'enfant. Chacune réserve aussi, sans la montrer, la place
   des textes des autres : la plus haute donne sa hauteur à toutes, à toutes les largeurs. */
import {$, $$} from '../dom.js';
import {has} from '../../state/enfant.js';
import {myDefis} from '../../regles/famille.js';
import {phraseDefis} from './defis.js';
import {phraseHabitudes} from './habitudes.js';
import {titreSourate} from './sourate.js';
import {phraseResultats} from './tresor.js';
import {titreMissions} from './aujourdhui.js';

const jumeau = texte => {
  const copie = texte.cloneNode(true);
  for (const e of [copie, ...copie.querySelectorAll('*')])
    for (const nom of ['id', 'data-t', 'tabindex']) e.removeAttribute(nom);
  copie.classList.add('jumeau');
  copie.setAttribute('aria-hidden', 'true');
  return copie;
};
export function egaliserBandes(P) {
  titreMissions(P);
  titreSourate();
  phraseHabitudes();
  phraseResultats();
  phraseDefis();
  const pages = ['aujourdhui', 'habitudes', 'jardin', 'tresor'];
  if (has('h')) pages.push('hashr');
  if (myDefis().length) pages.push('defis');
  $$('.jumeau').forEach(e => e.remove());
  const textes = pages.map(v => $(`#v-${v} .band .hrow > div`)),
    copies = textes.map(jumeau);
  textes.forEach((texte, i) =>
    copies.forEach((copie, j) => i !== j && texte.parentElement.append(copie.cloneNode(true))),
  );
}
