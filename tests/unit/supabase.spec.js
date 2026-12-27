// Connexion à Supabase : session, renouvellement, et ce qui ne doit jamais faire perdre la liaison d'une tablette.
import {readFile} from 'node:fs/promises';
import {expect, test} from '@playwright/test';

const PROJET = {url: 'https://essai.supabase.co', cle: 'sb_publishable_essai'};
const HEURE = 3600000;
const charger = () => import('../../src/sync/supabase/client.js');

function coffre() {
  const m = new Map();
  return {
    getItem: k => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: k => m.delete(k),
    tout: () => [...m.values()].join(),
  };
}
const reponse = (statut, corps) =>
  new Response(corps === undefined ? null : JSON.stringify(corps), {status: statut});
const jetons = n => ({access_token: `acces${n}`, refresh_token: `suite${n}`, expires_in: 3600});

/* Un faux serveur : `repondre` reçoit chaque demande ; tout est noté dans `demandes`. */
async function monter(repondre, projet = PROJET, boite = coffre()) {
  const {connexion} = await charger();
  const demandes = [];
  let heure = 1000;
  const c = connexion(projet, {
    coffre: () => boite,
    maintenant: () => heure,
    demander: async (url, options) => {
      const d = {
        url: url.replace(projet.url, ''),
        ...options,
        corps: options.body && JSON.parse(options.body),
      };
      demandes.push(d);
      return repondre(d, demandes.length);
    },
  });
  return {c, demandes, boite, avancer: ms => (heure += ms)};
}
const connecte = async repondre => {
  const t = await monter((d, n) => (n === 1 ? reponse(200, jetons(1)) : repondre(d, n)));
  await t.c.connecter('parent@exemple.invalid', 'mot-de-passe-secret');
  return t;
};
const renouvellements = t => t.demandes.filter(d => d.url.includes('grant_type=refresh_token'));

test('sans session, aucune demande ne part', async () => {
  const t = await monter(() => reponse(200, []));
  expect(t.c.connecte()).toBe(false);
  expect((await t.c.rest('copies')).ok).toBe(false);
  await t.c.deconnecter();
  expect(t.demandes).toEqual([]);
});

test('la connexion garde les jetons, jamais le mot de passe', async () => {
  const t = await connecte(() => reponse(200, []));
  expect(t.c.connecte()).toBe(true);
  expect(t.demandes[0].url).toBe('/auth/v1/token?grant_type=password');
  expect(t.demandes[0].headers.apikey).toBe(PROJET.cle);
  expect(t.boite.tout()).toContain('suite1');
  expect(t.boite.tout()).not.toContain('mot-de-passe-secret');
});

test('un mot de passe refusé ne garde rien', async () => {
  const t = await monter(() => reponse(400, {error_code: 'invalid_credentials'}));
  const r = await t.c.connecter('parent@exemple.invalid', 'faux');
  expect([r.ok, r.statut, t.c.connecte(), t.boite.tout()]).toEqual([false, 400, false, '']);
});

test('une demande porte le jeton, renouvelé avant son échéance', async () => {
  const t = await connecte(d => reponse(200, d.url.includes('refresh') ? jetons(2) : [{a: 1}]));
  expect((await t.c.rest('copies?select=*')).donnees).toEqual([{a: 1}]);
  expect(t.demandes.at(-1).url).toBe('/rest/v1/copies?select=*');
  expect(t.demandes.at(-1).headers.Authorization).toBe('Bearer acces1');
  t.avancer(HEURE);
  await t.c.rest('copies');
  expect(renouvellements(t).map(d => d.corps)).toEqual([{refresh_token: 'suite1'}]);
  expect(t.demandes.at(-1).headers.Authorization).toBe('Bearer acces2');
  expect(t.boite.tout()).toContain('suite2');
});

test('deux demandes en même temps ne renouvellent qu’une fois', async () => {
  const t = await connecte(d => reponse(200, d.url.includes('refresh') ? jetons(2) : []));
  t.avancer(HEURE);
  await Promise.all([t.c.rest('copies'), t.c.rest('demandes')]);
  expect(renouvellements(t)).toHaveLength(1);
});

test('un refus 401 renouvelle le jeton et rejoue une seule fois', async () => {
  const t = await connecte(d => (d.url.includes('refresh') ? reponse(200, jetons(2)) : reponse(401, {})));
  const r = await t.c.rest('copies');
  expect(r.statut).toBe(401);
  expect(renouvellements(t)).toHaveLength(1);
  expect(t.demandes.filter(d => d.url === '/rest/v1/copies')).toHaveLength(2);
});

for (const [quoi, panne] of [
  ['une coupure du réseau', () => Promise.reject(new TypeError('réseau'))],
  ['une panne du serveur', () => reponse(500, {})],
  ['trop de demandes', () => reponse(429, {error_code: 'over_request_rate_limit'})],
  ['une clé d’application refusée', () => reponse(401, {message: 'Invalid API key'})],
])
  test(`${quoi} ne fait pas perdre la session`, async () => {
    const t = await connecte(panne);
    t.avancer(2 * HEURE);
    expect((await t.c.rest('copies')).ok).toBe(false);
    expect(t.c.connecte()).toBe(true);
    expect(t.boite.tout()).toContain('suite1');
  });

test('un refus définitif oublie la session', async () => {
  const t = await connecte(() => reponse(400, {error_code: 'refresh_token_not_found'}));
  t.avancer(2 * HEURE);
  await t.c.rest('copies');
  expect([t.c.connecte(), t.boite.tout()]).toEqual([false, '']);
});

test('un refus n’efface pas la session qu’une autre fenêtre vient de renouveler', async () => {
  const boite = coffre();
  const t = await monter(
    (d, n) => {
      if (n === 1) return reponse(200, jetons(1));
      const s = JSON.parse(boite.getItem('mesVacances.supabase'));
      boite.setItem('mesVacances.supabase', JSON.stringify({...s, suite: 'suite-autre'}));
      return reponse(400, {error_code: 'refresh_token_already_used'});
    },
    PROJET,
    boite,
  );
  await t.c.connecter('parent@exemple.invalid', 'x');
  t.avancer(2 * HEURE);
  await t.c.rest('copies');
  expect(boite.tout()).toContain('suite-autre');
});

test('se déconnecter oublie la session et ne ferme que celle-ci', async () => {
  const t = await connecte(() => reponse(204));
  await t.c.deconnecter();
  expect([t.c.connecte(), t.boite.tout()]).toEqual([false, '']);
  expect(t.demandes.at(-1).url).toBe('/auth/v1/logout?scope=local');
});

test('un renouvellement en cours ne ressuscite pas une session fermée', async () => {
  let lacher;
  const attente = new Promise(r => (lacher = r));
  const t = await connecte(d => (d.url.includes('refresh') ? attente : reponse(204)));
  t.avancer(HEURE);
  const enCours = t.c.rest('copies');
  await t.c.deconnecter();
  lacher(reponse(200, jetons(2)));
  await enCours;
  expect([t.c.connecte(), t.boite.tout()]).toEqual([false, '']);
});

test('la session d’un projet ne sert pas pour un autre', async () => {
  const t = await connecte(() => reponse(200, []));
  const autre = await monter(() => reponse(200, []), {...PROJET, url: 'https://autre.supabase.co'}, t.boite);
  expect(autre.c.connecte()).toBe(false);
});

test('une fonction s’appelle avec ou sans session', async () => {
  const sans = await monter(() => reponse(200, {ok: 1}));
  expect((await sans.c.fonction('essai', {code: 'x'})).donnees).toEqual({ok: 1});
  expect(sans.demandes[0].url).toBe('/functions/v1/essai');
  expect(sans.demandes[0].headers.Authorization).toBeUndefined();
  const avec = await connecte(() => reponse(200, {}));
  await avec.c.fonction('essai', {});
  expect(avec.demandes.at(-1).headers.Authorization).toBe('Bearer acces1');
});

test('seule la version de main, à l’adresse publiée, vise la production, avec des clés publiques', async () => {
  const {PROJETS, projetPour} = await import('../../src/sync/supabase/projets.js');
  expect(projetPour('zahrati.app', 'production')).toBe(PROJETS.production);
  expect(projetPour('abdomane.github.io', 'production')).toBe(PROJETS.production); // l'ancienne adresse
  for (const h of ['localhost', '127.0.0.1', '', 'autre.github.io', 'zahrati.app.exemple.invalid'])
    expect(projetPour(h, 'production'), h).toBe(PROJETS.test);
  // une version de dev, même servie à l'adresse publiée, reste sur le projet de test
  for (const v of ['test', '', undefined]) expect(projetPour('zahrati.app', v)).toBe(PROJETS.test);
  expect(PROJETS.test.url).not.toBe(PROJETS.production.url);
  for (const p of Object.values(PROJETS)) expect(p.cle).toMatch(/^sb_publishable_/);
});

test('la publication construit pour la production, et ne part que de main', async () => {
  const lire = nom => readFile(new URL(`../../.github/workflows/${nom}`, import.meta.url), 'utf8');
  const publication = await lire('deploy.yml');
  expect(publication).toMatch(/npm run build\s+env:\s+PROJET_SUPABASE: production/);
  expect(publication).toMatch(/push:\s+branches: \[main\]\n/);
  expect(publication).toContain("if: github.ref == 'refs/heads/main'");
  // l'ancienne adresse ne renvoie jamais vers une nouvelle qui ne répond pas
  expect(publication).toMatch(/ancienne-adresse:\s+needs: publier/);
  expect(await lire('ci.yml')).not.toContain('PROJET_SUPABASE');
});

test('dev part à son adresse d’essai, jamais sur celle des tablettes', async () => {
  const essai = await readFile(new URL('../../.github/workflows/deploy-dev.yml', import.meta.url), 'utf8');
  expect(essai).toMatch(/push:\s+branches: \[dev\]\n/);
  expect(essai).toMatch(/PROJET_SUPABASE: test/);
  expect(essai).toContain('--branch=dev');
  expect(essai).not.toMatch(/deploy-pages|pages: write|PROJET_SUPABASE: production/);
});
