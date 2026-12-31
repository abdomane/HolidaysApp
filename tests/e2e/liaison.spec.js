// Espace parent, « Suivi à distance » : relier la tablette avec un code. Le serveur est toujours simulé ici.
import {expect, test} from '@playwright/test';
import {enfant, famille, malus} from '../fixtures/jeux.js';
import {espaceParent, ouvrir, rubrique, uneMinutePlusTard} from '../support/app.js';
import {fauxReglages} from '../support/faux-reglages.js';

const SERVEUR = 'https://blsocgfhkxlgkjtrpirz.supabase.co/**';
const CODE = 'ABCDEFGH2345';
const jeu = (plus = {}) => famille([enfant('k1', 'Enfant A'), enfant('k2', 'Enfant B')], plus);
const ENTETES = {'access-control-allow-origin': '*', 'access-control-allow-headers': '*'};
const COMPTE = {email: 'tablette@tablettes.invalid', motDePasse: 'secret', famille: 'f1', appareil: 'a1'};

/* Simule Supabase ; renvoie les demandes reçues. `statut` : réponse de la fonction de liaison ; `copie` : réponse
   à l'envoi de la copie d'un enfant ; `demandes` : les réponses des parents, retirées une fois confirmées. */
async function serveur(
  page,
  statut = 200,
  copie = () => 201,
  demandes = [],
  listes = fauxReglages('tablette'),
) {
  const recues = [];
  await page.route(SERVEUR, route => {
    const q = route.request();
    if (q.method() === 'OPTIONS') return route.fulfill({status: 204, headers: ENTETES});
    const chemin = new URL(q.url()).pathname;
    recues.push({chemin, corps: q.postDataJSON()});
    const repondre = (status, json) => route.fulfill({status, headers: ENTETES, json});
    if (chemin.endsWith('/relier-tablette'))
      return repondre(statut, statut === 200 ? COMPTE : {erreur: 'code'});
    if (chemin.endsWith('/token'))
      return repondre(200, {access_token: 'acces', refresh_token: 'suite', expires_in: 3600});
    if (chemin.endsWith('/demandes') && q.method() === 'GET') {
      // comme la vraie base : seuls les types demandés par la tablette lui sont rendus
      const types = new URL(q.url()).searchParams
        .get('type')
        ?.replace(/^in\.\(|\)$/g, '')
        .split(',');
      return repondre(
        200,
        demandes.filter(d => !types || types.includes(d.type)),
      );
    }
    if (chemin.endsWith('/demandes')) {
      const id = new URL(q.url()).searchParams.get('id').replace('eq.', '');
      demandes.splice(
        demandes.findIndex(d => d.id === id),
        1,
      );
    }
    if (chemin.endsWith('/reglages')) {
      const r = listes.repondre(q.method(), q.url(), q.postDataJSON());
      return repondre(r.statut, r.donnees);
    }
    if (chemin.endsWith('/copies')) return repondre(copie(q.postDataJSON()), {});
    return route.fulfill({status: 204, headers: ENTETES});
  });
  return recues;
}
const carte = page => page.locator('#c-suivi');
const liaison = page => page.evaluate(() => JSON.parse(localStorage.getItem('mesVacances.liaison')));
async function relier(page, code = CODE) {
  await page.fill('#rl-code', code);
  await page.click('[data-act="rl-go"]');
}

test('relier la tablette pour un seul enfant, puis la délier', async ({page}) => {
  const recues = await serveur(page);
  const erreurs = await ouvrir(page, jeu());
  await espaceParent(page);
  await expect(carte(page).locator('input[name="rl-k"]:checked')).toHaveCount(2);
  await carte(page).getByRole('checkbox', {name: 'Enfant B'}).uncheck();
  await relier(page, 'abcd-efgh-2345');
  await expect(carte(page).locator('.okm')).toContainText('Tablette reliée à votre compte');
  await expect(carte(page).locator('.kch')).toHaveText([/Enfant A/]);
  await expect(page.locator('#rl-code')).toHaveCount(0);
  const [demande] = recues;
  expect(demande.corps).toEqual({code: CODE, enfants: ['GIDTEST000k1']});
  expect((await liaison(page)).enfants).toEqual(['GIDTEST000k1']);

  // la liaison tient après un rechargement
  await page.reload();
  await espaceParent(page);
  await expect(carte(page).locator('.okm')).toBeVisible();

  await page.click('[data-act="rl-quit"]');
  await page.click('[data-act="rl-quit-ok"]');
  await expect(page.locator('#rl-code')).toBeVisible();
  expect(await liaison(page)).toBe(null);
  expect(erreurs).toEqual([]);
});

const copies = recues => recues.filter(r => r.chemin.endsWith('/copies')).map(r => r.corps);

test('une fois reliée, la tablette envoie la copie de l’enfant choisi, puis chaque changement', async ({
  page,
}) => {
  const recues = await serveur(page);
  const erreurs = await ouvrir(page, jeu());
  await espaceParent(page);
  await carte(page).getByRole('checkbox', {name: 'Enfant B'}).uncheck();
  await relier(page);
  await expect(carte(page)).toContainText(/Dernier envoi\s: jeu.\s24\sdéc.,\s12:00/);
  expect(copies(recues)).toHaveLength(1);
  const [copie] = copies(recues);
  expect(copie).toMatchObject({
    enfant_gid: 'GIDTEST000k1',
    famille_id: 'f1',
    appareil_id: 'a1',
    version_format: 3,
  });
  expect(JSON.stringify(copie)).not.toMatch(/Enfant B|1234/);

  await rubrique(page, 'recompenses');
  await page.click('[data-act="bonus"][data-v="1"]');
  await expect.poll(() => copies(recues).length, {timeout: 15000}).toBe(2);
  expect(copies(recues)[1].contenu.enfant.bonus).toBe(1);

  // la carte « Sauvegarde » ne dit plus que rien n'est envoyé
  await rubrique(page, 'reglages');
  await expect(page.locator('#c-bk')).toContainText('envoie en ligne la copie');
  await expect(page.locator('#c-bk')).not.toContainText('rien n’est envoyé');
  expect(erreurs).toEqual([]);
});

for (const [lang, statut, attendu] of [
  ['fr', 403, 'Envoi refusé pour Enfant A'],
  ['fr', 500, 'Il sera retenté automatiquement'],
  ['ar', 403, 'رُفض الإرسال'],
])
  test(`un envoi qui échoue se voit dans la carte (${lang}, ${statut})`, async ({page}) => {
    await serveur(page, 200, c => (c.enfant_gid === 'GIDTEST000k1' ? statut : 201));
    await ouvrir(page, jeu({lang}));
    await espaceParent(page);
    await relier(page);
    await expect(carte(page).locator('.warn')).toContainText(attendu);
    // l'autre enfant, lui, est bien parti
    await expect(carte(page).locator('.warn small')).toBeVisible();
    await expect(carte(page).locator('.warn')).not.toContainText('Enfant B');
    const deborde = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(deborde).toBeLessThanOrEqual(0);
  });

for (const [lang, message] of [
  ['fr', /Papa ou Maman a validé\s: \+2 pièces d’or/],
  ['ar', 'أكّد بابا أو ماما: +عملتان ذهبيتان'],
])
  test(`un parent valide une habitude depuis son téléphone : l’enfant reçoit ses pièces (${lang})`, async ({
    page,
  }) => {
    const demandes = [];
    const recues = await serveur(page, 200, () => 201, demandes);
    const lit = {
      id: 'habit1',
      t: 'Faire mon lit',
      k: 'lit',
      c: 2,
      note: '',
      at: 1,
      h: 'ha1',
      jr: '2026-12-24',
    };
    const kid = enfant('k1', 'Enfant A', {
      ba: {list: [], req: [lit], got: [], conv: [], creq: []},
      ha: {list: [{id: 'ha1', k: 'lit', t: 'Faire mon lit', c: 2, i: '🛏️'}]},
    });
    const erreurs = await ouvrir(page, famille([kid], {lang}));
    await espaceParent(page);
    demandes.push({
      id: 'd1',
      enfant_gid: 'GIDTEST000k1',
      type: 'habitude',
      decision: 'accepter',
      cible_id: 'habit1',
    });
    await relier(page);
    await expect(page.locator('#toast')).toHaveText(message);
    await expect.poll(() => demandes).toEqual([]);
    const reponse = recues.find(r => r.chemin.endsWith('/demandes') && r.corps);
    expect(reponse.corps).toEqual({statut: 'appliquee'});
    expect(copies(recues)[0].contenu.enfant.ba.got).toMatchObject([{id: 'habit1', n: 2}]);
    const garde = await page.evaluate(() => JSON.parse(localStorage.getItem('mesVacances.v2')).kids[0].ba);
    expect([garde.req, garde.got.map(g => g.n)]).toEqual([[], [2]]);
    expect(erreurs).toEqual([]);
  });

for (const [lang, message] of [
  ['fr', /Papa ou Maman a validé\s: \+5 pièces d’or et \+2 étoiles/],
  ['ar', 'أكّد بابا أو ماما: \u2066+5\u2069 عملات ذهبية و+نجمتان'],
])
  test(`bonne action et conversion acceptées à distance (${lang})`, async ({page}) => {
    const demandes = [
      {id: 'd1', type: 'action', decision: 'accepter', cible_id: 'action1', pieces: 5},
      {id: 'd2', type: 'conversion', decision: 'accepter', cible_id: 'conv1', pieces: null},
    ].map(d => ({...d, enfant_gid: 'GIDTEST000k1'}));
    const recues = await serveur(page, 200, () => 201, demandes);
    const kid = enfant('k1', 'Enfant A', {
      ba: {
        list: [],
        req: [{id: 'action1', t: 'Aider à table', k: '', c: 3, note: '', at: 1}],
        got: [{id: 'action0', t: 'Ranger', k: '', n: 8, at: 1}],
        conv: [],
        creq: [{id: 'conv1', p: 8, at: 1}],
      },
    });
    const erreurs = await ouvrir(page, famille([kid], {lang}));
    await espaceParent(page);
    await relier(page);
    await expect(page.locator('#toast')).toHaveText(message);
    await expect.poll(() => demandes).toEqual([]);
    const {ba} = copies(recues)[0].contenu.enfant;
    expect([ba.req, ba.creq, ba.got.map(g => g.n), ba.conv.map(c => c.p)]).toEqual([[], [], [8, 5], [8]]);
    expect(erreurs).toEqual([]);
  });

for (const [lang, message] of [
  ['fr', /Papa ou Maman a validé\s: \+2 étoiles\. Récompense accordée\s: Choisir le film/],
  ['ar', 'أكّد بابا أو ماما: +نجمتان. تمّت الموافقة على المكافأة: اختيار الفيلم'],
])
  test(`une récompense accordée à distance (${lang})`, async ({page}) => {
    const demandes = [
      {id: 'd1', type: 'recompense', decision: 'accepter', cible_id: 'recomp1'},
      {id: 'd2', type: 'conversion', decision: 'accepter', cible_id: 'conv1'},
      {id: 'd3', type: 'recompense', decision: 'refuser', cible_id: 'recomp2'},
    ].map(d => ({...d, enfant_gid: 'GIDTEST000k1', pieces: null}));
    const recues = await serveur(page, 200, () => 201, demandes);
    const kid = enfant('k1', 'Enfant A', {
      bonus: 20,
      rw: {
        list: [],
        req: [
          {id: 'recomp1', k: '', t: 'Choisir le film', a: 'اختيار الفيلم', c: 6, at: 1},
          {id: 'recomp2', k: '', t: 'Une glace', a: 'مثلجات', c: 9, at: 1},
        ],
        got: [],
      },
      ba: {
        list: [],
        req: [],
        got: [{id: 'action0', t: 'Ranger', k: '', n: 8, at: 1}],
        conv: [],
        creq: [{id: 'conv1', p: 8, at: 1}],
      },
    });
    const erreurs = await ouvrir(page, famille([kid], {lang}));
    await espaceParent(page);
    await relier(page);
    await expect(page.locator('#toast')).toHaveText(message);
    await expect.poll(() => demandes).toEqual([]);
    const {rw} = copies(recues)[0].contenu.enfant;
    expect([rw.req, rw.got.map(g => [g.id, g.c])]).toEqual([[], [['recomp1', 6]]]);
    expect(erreurs).toEqual([]);
  });

test('un code mal tapé ou aucun enfant choisi : rien ne part, et la saisie reste', async ({page}) => {
  const recues = await serveur(page);
  await ouvrir(page, jeu());
  await espaceParent(page);
  await relier(page, 'ABCD');
  await expect(carte(page).getByRole('alert')).toContainText('12 lettres et chiffres');
  await expect(page.locator('#rl-code')).toHaveValue('ABCD');
  await carte(page).getByRole('checkbox', {name: 'Enfant A'}).uncheck();
  await carte(page).getByRole('checkbox', {name: 'Enfant B'}).uncheck();
  await relier(page);
  await expect(carte(page).getByRole('alert')).toContainText('au moins un enfant');
  await expect(carte(page).locator('input[name="rl-k"]:checked')).toHaveCount(0);
  expect(recues).toEqual([]);
});

test('un code refusé le dit, et laisse la tablette non reliée', async ({page}) => {
  await serveur(page, 403);
  await ouvrir(page, jeu());
  await espaceParent(page);
  await relier(page);
  await expect(carte(page).getByRole('alert')).toContainText('Code refusé');
  expect(await liaison(page)).toBe(null);
});

test('« Tout effacer » efface aussi la liaison', async ({page}) => {
  await serveur(page);
  await ouvrir(page, jeu());
  await espaceParent(page);
  await relier(page);
  await expect(carte(page).locator('.okm')).toBeVisible();
  await rubrique(page, 'reglages');
  await page.click('[data-act="reset"]');
  await page.click('[data-act="reset-ok"]');
  await expect(page.locator('#accueil')).toBeVisible();
  const restes = await page.evaluate(() => Object.keys(localStorage));
  expect(restes.filter(k => /liaison|supabase/.test(k))).toEqual([]);
});

test('deux fenêtres : celle qui n’a plus la main n’envoie rien et n’applique aucune réponse', async ({
  page,
  context,
}) => {
  const recues = await serveur(page);
  await ouvrir(page, jeu());
  await espaceParent(page);
  await relier(page);
  await expect(carte(page).locator('.okm')).toBeVisible();
  await expect.poll(() => recues.filter(r => r.chemin.endsWith('/copies')).length).toBeGreaterThan(0);

  const autre = await context.newPage();
  await serveur(autre);
  await ouvrir(autre, undefined);
  await expect(page.locator('#ailleurs')).toBeVisible();
  await page.waitForTimeout(500); // une demande déjà partie se termine
  const avant = recues.length;
  await page.evaluate(() => dispatchEvent(new Event('online'))); // le réseau revient : envoi immédiat d'habitude
  await page.waitForTimeout(6000); // plus que les délais d'envoi groupé (4 et 5 s)
  expect(recues.slice(avant)).toEqual([]);

  // elle reprend la main : les échanges aussi
  await page.click('[data-act="ici"]');
  await expect.poll(() => recues.length).toBeGreaterThan(avant);
});

test('en arabe : la carte se lit de droite à gauche, le code de gauche à droite', async ({page}) => {
  await serveur(page, 403);
  await ouvrir(page, jeu({lang: 'ar'}));
  await espaceParent(page);
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(carte(page).locator('h2')).toHaveText('المتابعة عن بُعد');
  await expect(page.locator('#rl-code')).toHaveCSS('direction', 'ltr');
  await relier(page);
  await expect(carte(page).getByRole('alert')).toContainText('رُفض الرمز');
  // aucun texte français dans la carte, et rien ne dépasse de l'écran
  expect((await carte(page).innerText()).replace(/Enfant [AB]/g, '')).not.toMatch(/[a-zàéèê]{3,}/i);
  const deborde = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  expect(deborde).toBeLessThanOrEqual(0);
});

test.describe('application publiée', () => {
  test.use({serviceWorkers: 'block'});

  test('une tablette reliée n’écrit que vers la production, pour l’enfant relié', async ({page, baseURL}) => {
    // rien ne sort vraiment : chaque demande vers Supabase est notée, puis coupée
    const versSupabase = [];
    await page.route('https://*.supabase.co/**', route => {
      versSupabase.push({url: route.request().url(), corps: route.request().postData() || ''});
      return route.abort();
    });
    // l'application construite, servie sous l'adresse des tablettes
    await page.route('https://zahrati.app/**', async route => {
      const {pathname} = new URL(route.request().url());
      await route.fulfill({response: await route.fetch({url: baseURL + pathname})});
    });
    const url = 'https://bvosethvvzxayzbylsbp.supabase.co';
    const liee = {url, famille: 'f1', appareil: 'a1', enfants: ['GIDTEST000k1'], le: '2026-12-22T00:00:00Z'};
    const session = {url, acces: 'acces', suite: 'suite', fin: Date.parse('2030-01-01')};
    await page.addInitScript(cles => Object.entries(cles).forEach(([k, v]) => localStorage.setItem(k, v)), {
      'mesVacances.v2': JSON.stringify(jeu()),
      'mesVacances.liaison': JSON.stringify(liee),
      'mesVacances.supabase': JSON.stringify(session),
    });
    await page.goto('https://zahrati.app/index.html');
    await espaceParent(page);
    expect(new URL(page.url()).hostname).toBe('zahrati.app');
    await expect(page.locator('#c-kids')).toBeVisible();
    await expect(carte(page)).toBeVisible();
    const partis = () => versSupabase.map(q => q.corps).join();
    await expect.poll(partis, {timeout: 15000}).toContain('GIDTEST000k1');
    for (const q of versSupabase) expect(q.url).toContain(url);
    expect(partis()).not.toMatch(/GIDTEST000k2|Enfant B|1234/);
  });
});

for (const [lang, remplacee, pleine] of [
  [
    'fr',
    '« Le parc » a changé en ligne. Quelqu’un l’a modifiée avant vous : sa version est gardée (12 étoiles au lieu de ' +
      '15 étoiles).',
    '« Neuvième » : pas envoyée, liste pleine (8 habitudes sur 8). Supprimez-en une : l’envoi se fera tout seul.',
  ],
  [
    'ar',
    '«الحديقة»: تغيّر عبر الإنترنت. عدّله أحدهم قبلكم: تم الاحتفاظ بنسخته (12 نجمة بدل 15 نجمة).',
    '«التاسعة»: لم يُرسَل، القائمة ممتلئة (8 من 8 في قائمة العادات). احذفوا عنصرًا وسيُرسَل هذا تلقائيًا.',
  ],
])
  test(`listes modifiées sur le téléphone : reçues, et un conflit se dit (${lang})`, async ({page}) => {
    const gid = 'GIDTEST000k1';
    const listes = fauxReglages('tablette');
    await serveur(page, 200, () => 201, [], listes);
    // neuf habitudes sur la tablette, pour huit places en ligne
    const habitudes = Array.from({length: 8}, (_, i) => ({
      id: `h${i}`,
      k: '',
      t: `H${i}`,
      a: `ع${i}`,
      c: 1,
      i: '⭐',
    }));
    habitudes.push({id: 'h9', k: '', t: 'Neuvième', a: 'التاسعة', c: 1, i: '⭐'});
    const kid = enfant('k1', 'Enfant A', {
      rw: {list: [{id: 'r1', k: '', t: 'Le parc', a: 'الحديقة', c: 10}], req: [], got: []},
      ha: {list: habitudes},
    });
    const erreurs = await ouvrir(page, famille([kid], {lang}));
    await espaceParent(page);
    await relier(page);
    await expect.poll(() => listes.lignes.filter(l => l.genre === 'recompense')).toHaveLength(1);
    await expect.poll(() => listes.lignes.filter(l => l.genre === 'habitude')).toHaveLength(8);

    // le parent change le prix et ajoute un vélo ; au même moment, un parent change le prix sur la tablette
    const parc = listes.lignes.find(l => l.local_id === 'r1');
    Object.assign(parc, {version: 2, contenu: {...parc.contenu, c: 12}});
    const ligne = (genre, local_id, contenu) => ({
      enfant_gid: gid,
      genre,
      local_id,
      contenu,
      actif: true,
      version: 1,
    });
    listes.lignes.push(ligne('recompense', 'p1', {t: 'Un vélo', a: 'دراجة', c: 40, o: 1}));
    await rubrique(page, 'recompenses');
    await page.click('[data-act="rw-c"][data-id="r1"][data-v="1"]');
    await page.evaluate(() => dispatchEvent(new Event('online')));
    const carte = page.locator('#c-listes');
    await expect(carte).toContainText(remplacee);
    await expect(page.locator('#c-rw .prw')).toHaveCount(2);
    await expect(page.locator('#c-rw .prw output').first()).toHaveText('12');
    await expect(carte).toContainText(pleine);
    if (process.env.VUE) await carte.screenshot({path: `${process.env.VUE}/tablette-${lang}.png`});
    await page.click('[data-act="rg-compris"]');
    await expect(carte).not.toContainText(remplacee);
    await expect(carte).toContainText(pleine);
    await rubrique(page, 'habitudes');
    await expect(carte).toContainText(pleine); // dit aussi là où la place se libère
    await expect(page.locator('#c-ha .prw')).toHaveCount(9);

    // une place se libère : elle part toute seule
    await page.click('[data-act="ha-del"][data-id="h0"]');
    await expect
      .poll(async () => {
        await page.evaluate(() => dispatchEvent(new Event('online')));
        return listes.lignes.filter(l => l.genre === 'habitude' && l.actif).map(l => l.local_id);
      })
      .toContain('h9');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    if (process.env.VUE)
      await page.locator('#c-listes').screenshot({path: `${process.env.VUE}/tablette-${lang}.png`});
    expect(erreurs).toEqual([]);
  });

for (const [lang, ajoute, modifie, partout] of [
  [
    'fr',
    'Retard −3',
    'Prière oubliée −5',
    'Cette liste est la même sur toutes les tablettes reliées et sur le téléphone des parents.',
  ],
  [
    'ar',
    'تأخر \u2066−3\u2069',
    'صلاة فائتة \u2066−5\u2069',
    'هذه القائمة واحدة على كل اللوحات المرتبطة وعلى هاتف الوالدين.',
  ],
])
  test(`les malus de la famille : reçus et envoyés, sans toucher aux malus déjà donnés (${lang})`, async ({
    page,
  }) => {
    const listes = fauxReglages('tablette');
    await serveur(page, 200, () => 201, [], listes);
    const donne = {GIDTEST000k1: {mal0000001: malus('mal0000001', 2)}};
    const erreurs = await ouvrir(
      page,
      famille([enfant('k1', 'Enfant A')], {lang, fam: {malus: donne, defis: {}, enfants: {}, dirty: {}}}),
    );
    await espaceParent(page);
    await relier(page);
    const motifs = () => listes.lignes.filter(l => l.genre === 'motif');
    await expect.poll(motifs).toHaveLength(4);
    expect(motifs().every(l => l.enfant_gid === 'FAMILLE')).toBe(true);

    // le téléphone change la prière et ajoute « Retard »
    const priere = motifs().find(l => l.contenu.k === 'priere');
    Object.assign(priere, {version: 2, contenu: {...priere.contenu, c: 5}});
    listes.lignes.push({
      ...priere,
      local_id: 'p1',
      version: 1,
      contenu: {t: 'Retard', a: 'تأخر', c: 3, o: 9},
    });
    await rubrique(page, 'defis');
    await uneMinutePlusTard(page);
    await page.evaluate(() => dispatchEvent(new Event('online')));
    await expect(page.locator('#c-malus .mtb')).toHaveCount(5);
    await expect(page.locator('#c-malus .mtb').first()).toHaveText(modifie);
    await expect(page.locator('#c-malus .mtb').last()).toHaveText(ajoute);
    await expect(page.locator('#c-malus .mh .mv')).toContainText('−2');
    await page.click('#c-malus summary');
    await expect(page.locator('#c-malus')).toContainText(partout);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    if (process.env.VUE)
      await page.locator('#c-malus').screenshot({path: `${process.env.VUE}/malus-tab-${lang}.png`});

    // supprimé sur la tablette : supprimé pour toute la famille
    await page.click('[data-act="mt-del"][data-id="p1"]');
    await expect
      .poll(async () => {
        await page.evaluate(() => dispatchEvent(new Event('online')));
        return motifs().find(l => l.local_id === 'p1').actif;
      })
      .toBe(false);
    expect(erreurs).toEqual([]);
  });
