// Écrit confidentialite.html et suppression-compte.html : Google Play demande deux adresses lisibles sans l'application.
import {AR, L, brancherLangue} from '../src/i18n/langue.js';
import {textePolitique, texteSuppression, titrePolitique, titreSuppression} from '../src/i18n/politique.js';

export const PAGES = {
  'confidentialite.html': [titrePolitique, textePolitique],
  'suppression-compte.html': [titreSuppression, texteSuppression],
};

function enLangue(langue, fn) {
  brancherLangue(
    () => langue,
    () => 'f',
  );
  try {
    return fn();
  } finally {
    brancherLangue(
      () => 'fr',
      () => 'f',
    );
  }
}

const STYLE = `body{margin:0 auto;max-width:42rem;padding:1.25rem;font:1.0625rem/1.6 system-ui,sans-serif;color:#3d0a24;
background:#fff}a{color:#930c45}h1{font-size:1.6rem;line-height:1.3}h2{font-size:1.4rem;line-height:1.3}
h3{font-size:1.1rem;margin:1.6rem 0 .3rem}p{margin:.5rem 0}li{margin:.4rem 0}ul{padding-inline-start:1.3rem}
section+section{border-top:1px solid #ffcfe0;margin-top:2.5rem;padding-top:1rem}`;

export function page([titre, texte], indexee) {
  const partie = () =>
    `<section id="${AR() ? 'ar' : 'fr'}" lang="${AR() ? 'ar' : 'fr'}" dir="${AR() ? 'rtl' : 'ltr'}">
<h2>${titre()}</h2>${texte()}<p><a href="./">${L('Ouvrir l’application', 'فتح التطبيق')}</a></p></section>`;
  return `<!doctype html><html lang="fr"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">${indexee ? '' : '<meta name="robots" content="noindex">'}
<title>${enLangue('fr', titre)} - Zahrati</title><style>${STYLE}</style></head><body>
<h1>Zahrati - Muslim Kids Routine</h1><p><a href="#fr">Français</a> · <a href="#ar" lang="ar">العربية</a></p>
${['fr', 'ar'].map(l => enLangue(l, partie)).join('\n')}</body></html>`;
}
