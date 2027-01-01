// Le téléphone du parent : ajouter, modifier et retirer des récompenses, des habitudes et des bonnes actions.
import {enfant} from '../fixtures/jeux.js';
import {ouvrir} from '../support/app.js';
import {fauxReglages} from '../support/faux-reglages.js';
import {NOTE, mesureNote} from '../support/note.js';
import {connecter, ligne, ouvrirEnfant, ouvrirRubrique, serveurParent} from '../support/serveur-parent.js';
import {expect, test} from '../support/test.js';

const GID = 'GIDTEST000k1';
const ELEMENTS = {
  rw: [
    {id: 'r1', k: '', t: 'Sortie au parc', a: 'نزهة إلى الحديقة', c: 12, ic: 'tree'},
    {id: 'r2', k: '', t: 'Film en famille', a: 'فيلم عائلي', c: 20, ic: 'cinema'},
  ],
  ha: [{id: 'ha1', k: 'lit', t: 'Faire mon lit', c: 1, i: '🛏️'}],
  ba: [{id: 'b1', k: '', t: 'Aider un frère', a: 'مساعدة الأخ', c: 3}],
};
const GENRE = {rw: 'recompense', ha: 'habitude', ba: 'bonne_action'};
const enBase = (champ, x, o, plus = {}) => {
  const {id, ...contenu} = x;
  return {
    enfant_gid: GID,
    genre: GENRE[champ],
    local_id: id,
    contenu: {...contenu, o},
    actif: true,
    version: 1,
    modifie_le: '2026-12-23T09:00:00.000Z',
    modifie_depuis: 'tablette',
    ...plus,
  };
};
const mesure = page => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
const photo = (page, nom) =>
  process.env.VUE && page.screenshot({path: `${process.env.VUE}/${nom}.png`, animations: 'disabled'});

/* Ouvre une rubrique du premier enfant. listes : ce que la tablette a, et a déjà envoyé. */
async function monter(
  page,
  {lang = 'fr', rub = 'recompenses', listes = ELEMENTS, etat = {}, copie = c => c} = {},
) {
  const kid = enfant('k1', 'Enfant A', {
    rw: {list: listes.rw, req: [], got: []},
    ha: {list: listes.ha},
    ba: {list: listes.ba, req: [], got: [], conv: [], creq: []},
  });
  const lignes = Object.entries(listes).flatMap(([champ, l]) => l.map((x, i) => enBase(champ, x, i)));
  Object.assign(etat, {copies: [copie(ligne(kid))], reglages: fauxReglages('parent', lignes), ...etat});
  await serveurParent(page, etat);
  const erreurs = await ouvrir(page);
  if (lang === 'ar') await page.locator('label:has([name="ob-lang"][value="ar"])').click();
  await connecter(page);
  await ouvrirEnfant(page);
  if (rub) await ouvrirRubrique(page, rub);
  return {etat, erreurs, base: etat.reglages};
}
const rangs = page => page.locator('.sfc li');
const feuille = page => page.locator('#el-form');
const actifs = (base, genre) =>
  base.lignes.filter(l => l.actif && l.genre === genre).map(l => `${l.contenu.t} ${l.contenu.c}`);

const TEXTES = {
  fr: {
    compte: '2 sur 30',
    ajouter: 'Ajouter une récompense',
    enregistre: 'Enregistré. La tablette le recevra bientôt.',
    supprimer: 'Supprimer « Glace » ?',
    neuf: 'Glace',
    change: 'Modifié depuis un autre appareil',
    coupe: 'Rien n’a été modifié. Vérifiez Internet puis réessayez.',
    recharger: 'Rechargez la tablette',
    tablette: 'Modifié sur la tablette, le 23 déc.',
    pleine: '8 habitudes sur 8',
    attend: 'Pas envoyé : liste pleine',
    vide: 'Aucune bonne action pour l’instant',
  },
  ar: {
    compte: '2 من 30',
    ajouter: 'إضافة مكافأة',
    enregistre: 'تمّ الحفظ. ستستلمه اللوحة قريبًا.',
    supprimer: 'حذف «مثلجات»؟',
    neuf: 'مثلجات',
    change: 'عُدِّل من جهاز آخر',
    coupe: 'لم يتغير شيء. تحققوا من الإنترنت ثم أعيدوا المحاولة.',
    recharger: 'أعيدوا تحميل اللوحة',
    tablette: 'عُدِّل على اللوحة بتاريخ',
    pleine: '8 من 8 في قائمة العادات',
    attend: 'لم يُرسَل: القائمة ممتلئة',
    vide: 'لا توجد أعمال طيبة بعد',
  },
};

for (const [lang, T] of Object.entries(TEXTES)) {
  test(`ajouter, modifier puis supprimer une récompense (${lang})`, async ({page}) => {
    const {base, erreurs} = await monter(page, {lang});
    await expect(page.locator('.sfc .sft b')).toHaveText(T.compte);
    await photo(page, `liste-${lang}`);
    await page.getByRole('button', {name: T.ajouter}).click();
    await page.fill('#el-t', 'Glace');
    await page.fill('#el-a', 'مثلجات');
    await expect(page.locator('#el-a')).toHaveAttribute('dir', 'rtl');
    await page.click('[data-act="fa-el-c"][data-v="-1"]');
    await page.check('input[name="el-d"][value="cake"]', {force: true});
    expect(await mesure(page)).toBe(true);
    await photo(page, `feuille-${lang}`);
    await page.click('#el-form button[type=submit]');
    await expect(page.locator('#toast')).toHaveText(T.enregistre);
    await expect(feuille(page)).toBeHidden();
    await expect(rangs(page).nth(2)).toContainText(T.neuf);
    const neuve = base.lignes.at(-1);
    expect(neuve.contenu).toEqual({t: 'Glace', a: 'مثلجات', c: 9, ic: 'cake', o: 2});
    expect(neuve.local_id).toMatch(/^[A-Za-z0-9]{4,40}$/);

    // modifier le prix : de 5 en 5 au-delà de 10, comme sur la tablette
    await rangs(page).first().locator('button').click();
    await page.click('[data-act="fa-el-c"][data-v="1"]');
    await page.click('#el-form button[type=submit]');
    await expect.poll(() => actifs(base, 'recompense')[0]).toBe('Sortie au parc 17');
    await expect(rangs(page).first()).toContainText('17');

    // supprimer demande toujours une confirmation
    await rangs(page).nth(2).locator('button').click();
    await page.click('[data-act="fa-el-suppr"]');
    await expect(page.locator('#sht')).toHaveText(T.supprimer);
    await photo(page, `supprimer-${lang}`);
    await page.click('[data-act="fa-el-suppr-ok"]');
    await expect(rangs(page)).toHaveCount(2);
    expect(actifs(base, 'recompense')).toEqual(['Sortie au parc 17', 'Film en famille 20']);
    expect(base.lignes).toHaveLength(5); // la ligne reste, pour que la tablette l'apprenne
    expect(erreurs).toEqual([]);
  });

  test(`modifié ailleurs entre-temps : la version actuelle remplace la saisie (${lang})`, async ({page}) => {
    const {base, erreurs} = await monter(page, {lang});
    await rangs(page).first().locator('button').click();
    await page.click('[data-act="fa-el-c"][data-v="1"]');
    const l = base.lignes[0];
    Object.assign(l, {version: 2, contenu: {...l.contenu, c: 30}});
    await page.click('#el-form button[type=submit]');
    await expect(page.locator('#el-avis')).toContainText(T.change);
    await expect(page.locator('#el-c')).toHaveAttribute('data-c', '30');
    await expect(page.locator('.elc')).toHaveClass(/change/);
    await expect(page.locator('#el-t')).not.toHaveClass(/change/);
    await photo(page, `conflit-${lang}`);
    expect(l.contenu.c).toBe(30);
    await page.click('[data-act="fa-el-c"][data-v="-1"]');
    await page.click('#el-form button[type=submit]');
    await expect.poll(() => l.contenu.c).toBe(25);
    expect(erreurs).toEqual([]);
  });

  test(`sans connexion : la saisie reste, rien n’est modifié (${lang})`, async ({page}) => {
    const {etat, base} = await monter(page, {lang});
    await rangs(page).first().locator('button').click();
    await page.fill('#el-t', 'Autre nom');
    etat.panne = 'reseau';
    await page.click('#el-form button[type=submit]');
    await expect(page.locator('#el-avis')).toContainText(T.coupe);
    await expect(page.locator('#el-t')).toHaveValue('Autre nom');
    expect(base.lignes[0].version).toBe(1);
    await photo(page, `coupe-${lang}`);
    etat.panne = '';
    await page.click('#el-form button[type=submit]');
    await expect.poll(() => base.lignes[0].contenu.t).toBe('Autre nom');
  });

  test(`liste pleine, et un élément qui attend sa place (${lang})`, async ({page}) => {
    const ha = Array.from({length: 9}, (_, i) => ({
      id: `h${i}`,
      k: '',
      t: `H${i}`,
      a: `ع${i}`,
      c: 1,
      i: '⭐',
    }));
    const {base} = await monter(page, {lang, rub: '', listes: {...ELEMENTS, ha}});
    base.lignes = base.lignes.filter(l => l.local_id !== 'h8');
    await page.click('#sf-lire');
    await ouvrirRubrique(page, 'habitudes');
    await expect(page.locator('.sfc .warn')).toContainText(T.pleine);
    await expect(page.locator('.sfc .warn')).toContainText(T.attend);
    await expect(rangs(page).nth(8).locator('.sfq')).toHaveText(T.attend);
    await expect(page.locator('.sfc .sft b')).toHaveText(lang === 'fr' ? '8 sur 8' : '8 من 8');
    await expect(page.locator('.sfplus')).toBeDisabled();
    expect(await mesure(page)).toBe(true);
    await photo(page, `pleine-${lang}`);
  });

  test(`tablette pas encore rechargée : la liste se lit sans se modifier (${lang})`, async ({page}) => {
    const {erreurs} = await monter(page, {
      lang,
      rub: '',
      copie: c => ({...c, contenu: {...c.contenu, reglages: undefined}}),
    });
    await expect(page.locator('.sfnav .warn')).toContainText(T.recharger);
    await photo(page, `recharger-${lang}`);
    await ouvrirRubrique(page, 'recompenses');
    await expect(page.locator('.sfrub .warn')).toContainText(T.recharger);
    await expect(rangs(page)).toHaveCount(2);
    await expect(page.locator('.sfc button')).toHaveCount(0);
    expect(erreurs).toEqual([]);
  });

  test(`liste vide, et un élément modifié sur la tablette (${lang})`, async ({page}) => {
    const {base, erreurs} = await monter(page, {lang, rub: 'actions', listes: {...ELEMENTS, ba: []}});
    await expect(page.locator('.card.vide')).toContainText(T.vide);
    await photo(page, `vide-${lang}`);
    await page.locator('.card.vide button').click();
    await expect(page.locator('.eld')).toHaveCount(0); // une bonne action n'a pas de dessin
    await page.click('#el-form button[type=submit]');
    await expect(page.locator('#el-avis .warn')).toBeVisible(); // il manque un nom
    await page.fill('#el-t', 'Ranger');
    await page.click('#el-form button[type=submit]');
    await expect.poll(() => actifs(base, 'bonne_action')).toEqual(['Ranger 2']);

    base.lignes[1].version = 2; // changé sur la tablette le 23
    await page.click('#sf-ret');
    await page.click('#sf-lire');
    await ouvrirRubrique(page, 'recompenses');
    await expect(rangs(page).nth(1).locator('.sfq')).toContainText(T.tablette);
    await expect(rangs(page).first().locator('.sfq')).toHaveCount(0);
    await photo(page, `tablette-modif-${lang}`);
    expect(erreurs).toEqual([]);
  });
}

test('une habitude d’origine garde sa traduction quand seules ses pièces changent', async ({page}) => {
  const {base} = await monter(page, {rub: 'habitudes'});
  await rangs(page).first().locator('button').click();
  await expect(page.locator('#el-a')).toHaveValue('ترتيب سريري');
  await page.click('[data-act="fa-el-c"][data-v="1"]');
  await page.click('#el-form button[type=submit]');
  await expect
    .poll(() => base.lignes.find(l => l.genre === 'habitude').contenu)
    .toEqual({
      t: 'Faire mon lit',
      k: 'lit',
      c: 2,
      i: '🛏️',
      o: 0,
    });
});

test('supprimé ailleurs pendant la modification : la feuille se ferme et le dit', async ({page}) => {
  const {base} = await monter(page);
  await rangs(page).first().locator('button').click();
  await page.click('[data-act="fa-el-c"][data-v="1"]');
  Object.assign(base.lignes[0], {actif: false, version: 2});
  await page.click('#el-form button[type=submit]');
  await expect(page.locator('#toast')).toHaveText('Déjà supprimé depuis un autre appareil.');
  await expect(page.locator('#sheet')).toBeHidden();
  await expect(rangs(page)).toHaveCount(1);
});

test('base sans la table des listes : tout le reste se lit comme avant', async ({page}) => {
  const etat = {};
  const {erreurs} = await monter(page, {etat, rub: ''});
  etat.reglages.panne = 404;
  await page.click('#sf-lire');
  await ouvrirRubrique(page, 'recompenses');
  await expect(rangs(page)).toHaveCount(2);
  await expect(page.locator('.sfc')).toContainText('Cette liste se modifie sur la tablette.');
  expect(erreurs).toEqual([]);
});

test('sur grand écran, la feuille s’ouvre aussi', async ({page}) => {
  const {base} = await monter(page);
  await page.setViewportSize({width: 1024, height: 768});
  await rangs(page).first().locator('button').click();
  await photo(page, 'grand');
  await page.click('[data-act="fa-el-c"][data-v="1"]');
  await page.click('#el-form button[type=submit]');
  await expect.poll(() => base.lignes[0].contenu.c).toBe(17);
});

test('la feuille propose la traduction du nom, à relire avant d’enregistrer', async ({page}) => {
  await page.route('https://api.mymemory.translated.net/**', route =>
    route.fulfill({
      headers: {'access-control-allow-origin': '*'},
      json: {responseData: {translatedText: 'مثلجات'}, responseStatus: 200},
    }),
  );
  const {base} = await monter(page);
  await page.click('.sfplus');
  await page.fill('#el-t', 'Glace');
  await page.click('[data-act="trad"]');
  await expect(page.locator('#el-a')).toHaveValue('مثلجات');
  expect(base.lignes).toHaveLength(4); // rien n'est enregistré avant « Enregistrer »
  await page.click('#el-form button[type=submit]');
  await expect.poll(() => base.lignes.at(-1).contenu.a).toBe('مثلجات');
});

const NOTES = {
  fr: 'Modifié sur la tablette, le 23 déc.',
  ar: 'عُدِّل على اللوحة بتاريخ 23 ديسمبر',
};

for (const [lang, texte] of Object.entries(NOTES))
  test(`la note « modifié sur la tablette » tient sur une ligne, à 360 px (${lang})`, async ({page}) => {
    await page.setViewportSize({width: 360, height: 780});
    const {base, erreurs} = await monter(page, {lang, rub: 'habitudes'});
    const l = base.lignes.find(x => x.genre === 'habitude');
    l.version = 2;
    l.contenu = {...l.contenu, t: 'Faire les exercices de la langue', a: 'القيام بتمارين اللسان'};
    await page.click('#sf-lire');
    const note = rangs(page).first().locator('.sfq.bleu');
    await expect(note).toHaveText(texte);
    expect(await mesureNote(note)).toEqual(NOTE);
    expect(await mesure(page)).toBe(true);
    await photo(page, `note-habitude-${lang}`);
    expect(erreurs).toEqual([]);
  });

const PIECES = {
  fr: {sans: 'sans pièce', un: '1 pièce d’or', deux: '2 pièces d’or', trois: '3 pièces d’or'},
  ar: {sans: 'بدون عملات', un: 'عملة ذهبية واحدة', deux: 'عملتان ذهبيتان', trois: '3 عملات ذهبية'},
};

for (const [lang, T] of Object.entries(PIECES))
  test(`les pièces d’or sont dessinées, avec un chiffre à partir de 2 (${lang})`, async ({page}) => {
    await page.setViewportSize({width: 360, height: 780});
    const ha = [0, 1, 3].map((c, i) => ({id: `h${i}`, k: '', t: `H${i}`, a: `ع${i}`, c, i: '⭐'}));
    const ba = [{id: 'b1', k: '', t: 'Aider un frère', a: 'مساعدة الأخ', c: 2}];
    const {erreurs} = await monter(page, {lang, rub: 'habitudes', listes: {...ELEMENTS, ha, ba}});
    const valeurs = rangs(page).locator('b');
    await expect(valeurs).toHaveText([T.sans, '', '3']);
    await expect(valeurs.nth(0).locator('img')).toHaveCount(0);
    for (const [i, nom] of [
      [1, T.un],
      [2, T.trois],
    ]) {
      await expect(valeurs.nth(i)).toHaveAttribute('aria-label', nom);
      await expect(valeurs.nth(i).locator('img')).toBeVisible();
    }
    expect(await mesure(page)).toBe(true);
    await photo(page, `pieces-habitudes-${lang}`);
    await page.click('#sf-ret');
    await ouvrirRubrique(page, 'actions');
    await expect(valeurs).toHaveText(['2']);
    await expect(valeurs).toHaveAttribute('aria-label', T.deux);
    await expect(valeurs.locator('img')).toBeVisible();
    await photo(page, `pieces-actions-${lang}`);
    expect(erreurs).toEqual([]);
  });
