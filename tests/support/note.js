/* La note « ☆ Modifié sur la tablette » : sur une seule ligne, sous son élément et sur toute sa largeur. */
export const NOTE = {lignes: 1, deborde: false, pleine: true, dessous: true, etoile: '"☆ "'};

export const mesureNote = note =>
  note.evaluate(n => {
    const r = n.getBoundingClientRect();
    const autres = [...n.parentElement.children].filter(c => c !== n);
    return {
      lignes: Math.round(r.height / parseFloat(getComputedStyle(n).lineHeight)),
      deborde: n.scrollWidth > n.clientWidth,
      pleine: r.width >= n.closest('li').getBoundingClientRect().width - 2,
      dessous: r.top >= Math.max(...autres.map(c => c.getBoundingClientRect().bottom)) - 1,
      etoile: getComputedStyle(n, '::before').content,
    };
  });
