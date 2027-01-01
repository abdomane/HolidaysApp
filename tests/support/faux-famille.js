// Le côté serveur des tablettes reliées, en mémoire : echanger_famille (migration 12). Les vrais droits sont vérifiés
// dans supabase/tests/grandes-familles.test.sql ; ici, on vérifie ce que la tablette envoie et ce qu'elle fait des réponses.
import {fauxReglages} from './faux-reglages.js';

const PROJET = 'https://blsocgfhkxlgkjtrpirz.supabase.co';
const ENTETES = {'access-control-allow-origin': '*', 'access-control-allow-headers': '*'};

/* tablettes : {appareil: {famille, enfants: [gid]}}. partages : les gid montrés aux autres familles. */
export function fausseFamille(tablettes) {
  const base = {enfants: {}, defis: {}, malus: {}};
  const etat = {base, panne: null, partages: new Set(), envois: [], reglages: {}};
  /* les réponses qu'un parent a données sur son téléphone, et les copies reçues des tablettes */
  Object.assign(etat, {demandes: [], copies: []});
  const appareils = {...tablettes};

  etat.echanger = (appareil, envoi) => {
    const {famille, enfants} = appareils[appareil];
    etat.envois.push({appareil, envoi});
    const deLaFamille = g => base.enfants[g]?.famille === famille;
    for (const [g, e] of Object.entries(envoi.enfants || {}))
      if (enfants.includes(g)) base.enfants[g] = {famille, contenu: e};
    for (const [id, d] of Object.entries(envoi.defis || {})) {
      const avant = base.defis[id];
      if (!avant || (avant.famille === famille && d.u > avant.contenu.u))
        base.defis[id] = {famille, contenu: d};
    }
    for (const [g, m] of Object.entries(envoi.malus || {}))
      if (deLaFamille(g))
        for (const [id, e] of Object.entries(m)) {
          const liste = ((base.malus[famille] ||= {})[g] ||= {});
          if (!liste[id] || e.u > liste[id].u) liste[id] = e;
        }
    for (const g of envoi.retires || []) {
      if (!enfants.includes(g)) continue;
      delete base.enfants[g];
      delete base.malus[famille]?.[g];
      for (const d of Object.values(base.defis))
        if (d.contenu.k.includes(g))
          d.contenu = {...d.contenu, k: d.contenu.k.filter(x => x !== g), u: d.contenu.u + 1};
    }
    const visible = ([g, e]) => e.famille === famille || etat.partages.has(g);
    const miens = Object.keys(base.enfants).filter(g => deLaFamille(g) && etat.partages.has(g));
    return {
      enfants: Object.fromEntries(
        Object.entries(base.enfants)
          .filter(visible)
          .map(([g, e]) => [g, {...e.contenu, fa: e.famille === famille}]),
      ),
      defis: Object.fromEntries(
        Object.entries(base.defis)
          .filter(([, d]) => d.famille === famille || d.contenu.k.some(g => miens.includes(g)))
          .map(([id, d]) => [id, {...d.contenu, au: d.famille !== famille}]),
      ),
      malus: base.malus[famille] || {},
    };
  };

  /* Relie cette page au serveur, comme si le code avait déjà été saisi. À appeler avant ouvrir(). */
  etat.relier = async (page, appareil) => {
    const {famille, enfants} = appareils[appareil];
    const reglages = (etat.reglages[famille] ||= fauxReglages('tablette'));
    await page.addInitScript(
      ([url, liaison]) => {
        if (sessionStorage.getItem('relie')) return;
        sessionStorage.setItem('relie', '1');
        const session = {url, acces: liaison.appareil, suite: 'suite', fin: Date.now() + 1e12};
        localStorage.setItem('mesVacances.supabase', JSON.stringify(session));
        localStorage.setItem('mesVacances.liaison', JSON.stringify({url, ...liaison}));
      },
      [PROJET, {famille, appareil, enfants, le: '2026-12-24T10:00:00.000Z'}],
    );
    await page.route(`${PROJET}/**`, route => {
      const q = route.request();
      if (q.method() === 'OPTIONS') return route.fulfill({status: 204, headers: ENTETES});
      if (etat.panne) return route.abort();
      const table = new URL(q.url()).pathname.split('/').pop();
      const repondre = (status, json) => route.fulfill({status, headers: ENTETES, json});
      if (table === 'echanger_famille')
        return repondre(200, etat.echanger(appareil, q.postDataJSON().p_envoi));
      if (table === 'demandes') {
        if (q.method() === 'GET') return repondre(200, etat.demandes);
        const id = new URL(q.url()).searchParams.get('id')?.replace('eq.', '');
        etat.demandes = etat.demandes.filter(d => d.id !== id);
      }
      if (table === 'copies') etat.copies.push(q.postDataJSON());
      if (table === 'reglages') {
        const r = reglages.repondre(q.method(), q.url(), q.postDataJSON());
        return repondre(r.statut, r.donnees);
      }
      return route.fulfill({status: 204, headers: ENTETES});
    });
  };
  return etat;
}
