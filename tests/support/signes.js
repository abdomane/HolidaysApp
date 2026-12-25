/* Pour chaque « +3 », « −5 » ou « +? » visible : le signe est-il bien dessiné à gauche du chiffre ? En arabe, sans
   isolement, le signe passe de l'autre côté (« 5− »). Renvoie les textes mal dessinés, et combien ont été regardés. */
export const signes = (page, selecteur) =>
  page.evaluate(sel => {
    const faux = [];
    let vus = 0;
    const gauche = (noeud, i) => {
      const r = document.createRange();
      r.setStart(noeud, i);
      r.setEnd(noeud, i + 1);
      return r.getBoundingClientRect().left;
    };
    for (const racine of document.querySelectorAll(sel)) {
      const marche = document.createTreeWalker(racine, NodeFilter.SHOW_TEXT);
      for (let n = marche.nextNode(); n; n = marche.nextNode()) {
        if (!n.parentElement.getClientRects().length) continue;
        /* les caractères d'isolement (U+2066, U+2069) peuvent se glisser entre le signe et le chiffre */
        for (const m of n.data.matchAll(/[+−](?=[\u2066\u2069]*[0-9?])/g)) {
          let i = m.index + 1;
          while (/[\u2066\u2069]/.test(n.data[i])) i++;
          vus++;
          if (gauche(n, m.index) >= gauche(n, i)) faux.push(n.data.trim().slice(0, 60));
        }
      }
    }
    return {faux, vus};
  }, selecteur);
