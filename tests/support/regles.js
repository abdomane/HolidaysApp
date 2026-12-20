// Donne accès aux règles enfermées dans le script de la page, sans modifier index.html :
// une ligne d'exposition est ajoutée dans la copie servie au navigateur de test.
import {readFileSync} from 'node:fs';
import {AUJOURDHUI} from '../fixtures/jeux.js';

const REPERE = 'const hot = window.claude && window.claude.hot;';
const EXPOSITION = `window.__mv = {
  plan, dayStat, stars, badges, totals, standings, ranked, daysOf, awardPrizes,
  normStore, normKid, normMal, normDefi, okUrl, okId, withKid,
  get store() { return store; },
  charger(x) { store = normStore(x); st = curKid(); },
};
`;

export async function ouvrirRegles(page) {
  const source = readFileSync('dist/index.html', 'utf8');
  if (source.split(REPERE).length !== 2) throw new Error('Repère d’exposition introuvable dans index.html');
  await page.route('**/index.html', route =>
    route.fulfill({
      contentType: 'text/html; charset=utf-8',
      body: source.replace(REPERE, () => EXPOSITION + REPERE),
    }),
  );
  await page.clock.setFixedTime(new Date(`${AUJOURDHUI}T12:00:00+01:00`));
  await page.goto('/index.html');
  await page.waitForFunction(() => window.__mv);
}

// Calcule tout ce qui est figé, pour chaque enfant et chaque défi d'un jeu.
export function mesurer(page, jeu) {
  return page.evaluate(donnees => {
    const mv = window.__mv;
    mv.charger(donnees);
    const enfants = mv.store.kids.map(k =>
      mv.withKid(k, () => {
        const P = mv.plan();
        return {
          nom: k.s.name,
          plan: P.rows.map(r => [r.d, r.type, r.kind, r.n, r.from, r.to, r.planned]),
          recitation: P.rec,
          reste: P.left,
          jours: P.all.map(d => {
            const s = mv.dayStat(d, P);
            return [d, s.req.join(' '), s.done.join(' '), s.n, s.full, s.rest];
          }),
          totaux: mv.totals(P),
          etoiles: mv.stars(P),
          badges: mv.badges(P).map(b => [b.id, b.cur, b.goal, b.ok]),
        };
      }),
    );
    const defis = Object.values(mv.store.fam.defis).map(df => ({
      id: df.id,
      classement: mv.ranked(mv.standings(df)),
    }));
    return {enfants, defis};
  }, jeu);
}
