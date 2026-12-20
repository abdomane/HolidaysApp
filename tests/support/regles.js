// Les règles sont exposées dans window.__mv par la construction de test (voir la fin de src/app.js).
import {AUJOURDHUI} from '../fixtures/jeux.js';

export async function ouvrirRegles(page) {
  await page.clock.setFixedTime(new Date(`${AUJOURDHUI}T12:00:00+01:00`));
  await page.goto('/index.html');
  await page.waitForFunction(() => window.__mv);
}

// Calcule tout ce qui est figé, pour chaque enfant et chaque défi d'un jeu.
export function mesurer(page, jeu) {
  return page.evaluate(donnees => {
    const mv = window.__mv;
    mv.charger(donnees);
    const enfants = mv.store.kids.map(k => {
      const P = mv.plan(k);
      return {
        nom: k.s.name,
        plan: P.rows.map(r => [r.d, r.type, r.kind, r.n, r.from, r.to, r.planned]),
        recitation: P.rec,
        reste: P.left,
        jours: P.all.map(d => {
          const s = mv.dayStat(k, d, P);
          return [d, s.req.join(' '), s.done.join(' '), s.n, s.full, s.rest];
        }),
        totaux: mv.totals(k, P),
        etoiles: mv.stars(k, P),
        /* les 13 badges d'origine : ceux des plans cumulés ont leurs propres tests */
        badges: mv
          .badges(k, P)
          .filter(b => !/^(mem|rev|en|fr|ar)\d/.test(b.id))
          .map(b => [b.id, b.cur, b.goal, b.ok]),
      };
    });
    const defis = Object.values(mv.store.fam.defis).map(df => ({
      id: df.id,
      classement: mv.ranked(mv.standings(df)),
    }));
    return {enfants, defis};
  }, jeu);
}
