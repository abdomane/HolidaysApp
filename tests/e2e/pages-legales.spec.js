// Les deux pages demandées par Google Play : lisibles sans l'application, sans compte et sans JavaScript.
import {readFileSync} from 'node:fs';
import {expect, test} from '../support/test.js';

test.use({javaScriptEnabled: false, viewport: {width: 390, height: 844}});

for (const [fichier, fr, ar, mots] of [
  [
    'confidentialite',
    'Vos données et celles de vos enfants',
    'بياناتكم وبيانات أطفالكم',
    ['CNIL', 'Cloudflare'],
  ],
  ['suppression-compte', 'Supprimer un compte Zahrati', 'حذف حساب في تطبيق زهرتي', ['Supprimer mon compte']],
])
  test(`${fichier}.html se lit en français et en arabe`, async ({page}) => {
    await page.goto(`/${fichier}.html`);
    await expect(page.locator('#fr h2')).toHaveText(fr);
    await expect(page.locator('#ar h2')).toHaveText(ar);
    await expect(page.locator('#ar')).toHaveCSS('direction', 'rtl');
    for (const m of mots) await expect(page.locator('#fr')).toContainText(m);
    for (const l of ['fr', 'ar'])
      await expect(page.locator(`#${l} a[href^="mailto:"]`).first()).toHaveText('hello@zahrati.app');
    await expect(page.locator('#ar')).not.toContainText('Vous');
    await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
    expect(await page.locator('html').evaluate(e => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(0);
    if (process.env.VUE) await page.screenshot({path: `${process.env.VUE}/${fichier}.png`, fullPage: true});
  });

test('la politique distingue les usages d’aujourd’hui de ceux qui sont prévus', async ({page}) => {
  await page.goto('/confidentialite.html');
  const [fr, ar] = [page.locator('#fr'), page.locator('#ar')];
  await expect(fr).not.toContainText('Ces données servent seulement');
  for (const m of [
    'pas encore disponibles',
    'Retrouver votre enfant sur une nouvelle tablette',
    'totaux sans nom',
    'sourates « déjà connues »',
    'J’ai récité',
  ])
    await expect(fr).toContainText(m);
  for (const m of [
    'غير متاحين بعد',
    'استعادة بيانات طفلكم على لوحة جديدة',
    'مجاميع بلا أسماء',
    'محفوظة من قبل',
    'لقد سمّعتُ',
  ])
    await expect(ar).toContainText(m);
});

test('la politique nomme ce qui part, et ce que voient les familles d’un groupe', async ({page}) => {
  await page.goto('/confidentialite.html');
  for (const [l, enfant, groupe, mots, adresse] of [
    ['#fr', 'Pour votre enfant', 'Si vous entrez dans un groupe (', ['fille ou garçon', 'thème'], 'e-mail'],
    ['#ar', 'عن طفلكم', 'إذا دخلتم مجموعة (', ['بنت أو ولد', 'المظهر'], 'بريدكم الإلكتروني'],
  ]) {
    const [chez, vu] = [
      page.locator(`${l} li`, {hasText: enfant}).first(),
      page.locator(`${l} p`, {hasText: groupe}),
    ];
    for (const m of mots) for (const texte of [chez, vu]) await expect(texte).toContainText(m);
    await expect(vu).toContainText(adresse);
  }
});

test('la politique dit que Resend envoie les e-mails, et que Gmail reçoit ceux des parents', async ({
  page,
}) => {
  await page.goto('/confidentialite.html');
  await expect(page.locator('body')).not.toContainText('@gmail.com');
  await expect(page.locator('#fr li', {hasText: 'Cloudflare'})).toContainText('transmet aussi');
  await expect(page.locator('#ar li', {hasText: 'Cloudflare'})).toContainText('وينقل أيضًا');
  for (const [l, gmail, textes] of [
    [
      '#fr',
      'reçoit vos messages',
      ['envoie les e-mails', 'États-Unis', '30 jours', 'aucune donnée d’enfant'],
    ],
    ['#ar', 'يستقبل رسائلكم', ['يرسل رسائل التطبيق', 'الولايات المتحدة', '30 يومًا', 'أي بيانات عن الأطفال']],
  ]) {
    const ligne = page.locator(`${l} li`).filter({has: page.locator('b', {hasText: 'Resend'})});
    await expect(ligne).toHaveCount(1);
    for (const m of textes) await expect(ligne).toContainText(m);
    await expect(ligne).not.toContainText(/prévu|مخطَّط/);
    await expect(page.locator(`${l} li`, {hasText: 'Google (Gmail)'})).toContainText(gmail);
  }
});

test('elles ne sont pas dans le noyau hors connexion, et la version d’essai ne les fait pas indexer', () => {
  expect(readFileSync('dist-test/sw.js', 'utf8')).not.toMatch(
    /confidentialite\.html|suppression-compte\.html/,
  );
  expect(readFileSync('dist-essai/confidentialite.html', 'utf8')).toContain('noindex');
});
