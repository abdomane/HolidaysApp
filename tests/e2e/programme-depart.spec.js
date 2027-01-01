// Un nouvel enfant démarre sans aucune mission choisie d'avance : le parent compose « Son programme ».
import {AUJOURDHUI, enfant, famille, jour} from '../fixtures/jeux.js';
import {
  changerLangue,
  choisirEnfant,
  choisirProgramme,
  creerProfil,
  espaceParent,
  lire,
  mission,
  onglet,
  ouvrir,
  rubrique,
} from '../support/app.js';
import {ligneDe, monter, ouvrirPlan, photo, tient} from '../support/plans-telephone.js';
import {expect, test} from '../support/test.js';

const TEXTES = {
  fr: {
    titre: 'Enfant A : son programme',
    aucune: 'Choisissez au moins une mission.',
    sourate: 'Choisissez la sourate à mémoriser.',
    revision: 'Choisissez au moins une sourate à réviser.',
    recitation: 'Récitation prévue',
    reprendre: 'Même programme que pour Enfant A',
    demander: /Quelle sourate mémoriser/,
    reviser: /Quelles sourates réviser/,
    plan: 'Sourates de ce plan',
    part: 'Enfant B : Sa sourate n’est pas encore choisie. Créez son plan à part.',
  },
  ar: {
    titre: 'برنامج Enfant A',
    aucune: 'اختاروا مهمة واحدة على الأقل.',
    sourate: 'اختاروا السورة المراد حفظها.',
    revision: 'اختاروا سورة واحدة على الأقل للمراجعة.',
    recitation: 'التسميع مقرّر يوم',
    reprendre: 'اعتماد برنامج Enfant A',
    demander: 'أي سورة للحفظ؟',
    reviser: 'أي سور للمراجعة؟',
    plan: 'سور هذه الخطة',
    part: 'Enfant B: لم تُختر سورته بعد. أنشئوا خطته على حدة.',
  },
};
const HASHR = /Al-Hashr|الحشر/;
const valider = page => page.click('#pg button[type=submit]');
const refuse = async (page, message) => {
  await valider(page);
  await expect(page.locator('#toast')).toHaveText(message);
  await expect(page.locator('#pg')).toBeVisible();
};
const juz = (page, k) => page.click(`#pg [data-act="pg-juz"][data-k="${k}"]`);
const idee = (page, k) => page.locator(`#pg [data-act="pg-idee"][data-k="${k}"]`);
const kid = async (page, i = 0) => (await lire(page)).kids[i];

/* Jusqu'à l'étape « Son programme » du premier enfant. */
async function jusquAuProgramme(page, lang) {
  const erreurs = await ouvrir(page);
  if (lang === 'ar') await page.locator('label:has([name="ob-lang"][value="ar"])').click();
  await choisirEnfant(page);
  await page.fill('#ob-name', 'Enfant A');
  await page.fill('#ob-pin', '1234');
  await page.fill('#ob-pin2', '1234');
  await page.click('#ob button[type=submit]');
  await expect(page.locator('#pg')).toBeVisible();
  return erreurs;
}
/* Un enfant qui n'a qu'une tâche libre, sans mémorisation ni révision, comme l'étape le crée. */
const sansSourate = (id, nom, reste = {}) =>
  enfant(id, nom, {
    reglages: {
      pid: `plan${id}libre`,
      tasks: ['csport'],
      cust: {csport: {t: 'Sport', ic: 'ball', col: 'turq', note: false, lg: '', k: 'sport'}},
      rev: {t: 'Révision', auto: true, j: [], l: []},
    },
    ...reste,
  });
const enLangue = (page, lang) => (lang === 'ar' ? changerLangue(page, 'ar') : null);

for (const [lang, T] of Object.entries(TEXTES))
  test.describe(lang, () => {
    test('rien n’est coché, et il faut au moins une mission', async ({page}) => {
      const erreurs = await jusquAuProgramme(page, lang);
      await expect(page.locator('#sht')).toHaveText(T.titre);
      await expect(page.locator('#pg .pgm')).toHaveCount(5);
      await expect(page.locator('#pg [aria-pressed="true"]')).toHaveCount(0);
      await expect(page.locator('#pg-s, #pg-pick')).toHaveCount(0);
      await expect(page.locator('#pg')).not.toContainText(T.recitation);
      expect(await tient(page)).toBe(true);
      await photo(page, `depart-vide-${lang}`);
      await refuse(page, T.aucune);
      await expect(mission(page, 'h')).toBeFocused();
      expect(await lire(page)).toBeNull(); // rien n'est enregistré avant la fin
      expect(erreurs).toEqual([]);
    });

    test('mémorisation et révision : rien de présélectionné, le choix est obligatoire', async ({page}) => {
      await jusquAuProgramme(page, lang);
      await mission(page, 'h').click();
      await expect(page.locator('#pg-s')).toHaveValue('');
      await expect(page.locator('#pg-a')).toHaveCount(0);
      await refuse(page, T.sourate);
      await expect(page.locator('#pg-s')).toBeFocused();
      await page.selectOption('#pg-s', '67');
      await expect(page.locator('#pg-b')).toHaveValue('30');
      const [du, au] = await Promise.all(['#pg-a', '#pg-b'].map(c => page.locator(c).boundingBox()));
      expect(du.y).toBe(au.y); // côte à côte, même à 390 px
      await page.fill('#pg-b', '12');
      await expect(page.locator('#pg')).toContainText(T.recitation);
      await mission(page, 'j').click();
      await expect(page.locator('#pg-b')).toHaveValue('12'); // la saisie reste
      await expect(page.locator('#pg [data-act="pg-juz"][aria-pressed="true"]')).toHaveCount(0);
      await refuse(page, T.revision);
      await juz(page, 29);
      await juz(page, 30);
      await juz(page, 29);
      expect(await tient(page)).toBe(true);
      await photo(page, `depart-sourates-${lang}`);
      await valider(page);
      await expect(page.locator('#sheet')).toBeHidden();
      const {s, ok} = await kid(page);
      expect(ok).toBe(true);
      expect(s).toMatchObject({name: 'Enfant A', tasks: ['h', 'j'], mem: {n: 67, a: 1, b: 12}});
      expect(s.rev).toMatchObject({t: 'Juz Amma', j: [30]});
      expect(s.rev.l).toHaveLength(37);
      await expect(page.locator('#panels .pan')).toHaveCount(2);
      await expect(page.locator('#v-aujourdhui')).not.toContainText(HASHR);
    });

    test('derrière la première page et la fiche, ni sourate ni missions', async ({page}) => {
      await ouvrir(page);
      if (lang === 'ar') await page.locator('label:has([name="ob-lang"][value="ar"])').click();
      await expect(page.locator('#accueil')).toBeVisible();
      await expect(page.locator('#panels')).toBeHidden();
      await choisirEnfant(page);
      await expect(page.locator('#panels')).toBeHidden();
      await expect(page.locator('.tabs')).toBeHidden();
      await expect(page.locator('#ob')).not.toContainText(T.recitation);
      await photo(page, `depart-fiche-${lang}`);
    });

    test('enfant suivant : rien de coché, ou le programme de l’autre en un geste', async ({page}) => {
      const a = enfant('k1', 'Enfant A', {reglages: {per: 5, types: {[jour(26)]: 'r'}, goal: 2}});
      await ouvrir(page, famille([a]));
      await enLangue(page, lang);
      const ajouter = async nom => {
        await espaceParent(page);
        await page.click('[data-act="kid-add"]');
        await page.fill('#kf-name', nom);
        await page.click('#kf button[type=submit]');
        await expect(page.locator('#pg [aria-pressed="true"]')).toHaveCount(0);
      };
      await ajouter('Enfant B');
      await photo(page, `depart-suivant-${lang}`);
      expect(await tient(page)).toBe(true);
      await page.getByRole('button', {name: T.reprendre}).click();
      await expect.poll(async () => (await lire(page)).kids.length).toBe(2);
      const copie = (await kid(page, 1)).s;
      for (const c of ['start', 'end', 'per', 'cdl', 'goal', 'tasks', 'types', 'mem'])
        expect(copie[c], c).toEqual(a.s[c]);
      expect(copie.rev.l).toEqual(a.s.rev.l);
      expect((await kid(page, 1)).rw.list).toMatchObject([{t: 'Dessert', c: 6}]);

      await ajouter('Enfant C');
      await choisirProgramme(page, ['l']);
      await expect.poll(async () => (await lire(page)).kids.length).toBe(3);
      const {s} = await kid(page, 2);
      expect(s).toMatchObject({
        name: 'Enfant C',
        tasks: ['l'],
        start: a.s.start,
        end: a.s.end,
        types: {},
        per: 3,
      });
      expect(s.rev.l).toEqual([]);
    });

    test('un enfant avec une seule tâche libre : aucun écran ne parle de sourate', async ({page}) => {
      const jours = {[AUJOURDHUI]: {x: {csport: {k: true}}, tk: ['csport']}};
      const erreurs = await ouvrir(page, famille([sansSourate('k1', 'Enfant A', {jours})]));
      await enLangue(page, lang);
      const sans = /Al-Hashr|Juz|récitation|sourate|الحشر|جزء|تسميع|سور/i;
      for (const vue of ['aujourdhui', 'habitudes', 'jardin', 'tresor']) {
        await onglet(page, vue);
        expect(await page.locator(`#v-${vue}`).innerText(), vue).not.toMatch(sans); // ce qui se voit
        await photo(page, `libre-${vue}-${lang}`);
      }
      await page.click('#tr-o3');
      expect(await page.locator('#v-tresor').innerText(), 'badges').not.toMatch(sans);
      await photo(page, `libre-badges-${lang}`);
      await onglet(page, 'jardin');
      await expect(page.locator('#duo')).toBeHidden();
      await espaceParent(page, 'bilan');
      expect(await page.locator('#pbody').innerText()).not.toMatch(sans);
      await photo(page, `libre-bilan-${lang}`);
      await rubrique(page, 'plans');
      expect(await page.locator('#pbody').innerText()).not.toMatch(HASHR);
      await expect(page.locator('#c-plan, #c-rev, #c-rec')).toHaveCount(0);
      expect(erreurs).toEqual([]);
    });

    test('espace parent : ajouter mémorisation ou révision demande la sourate', async ({page}) => {
      await ouvrir(page, famille([sansSourate('k1', 'Enfant A')]));
      await enLangue(page, lang);
      await espaceParent(page, 'plans');
      const remettre = id => page.click(`#c-tasks [data-act="tk-on"][data-id="${id}"]`);
      await remettre('h');
      await expect(page.locator('#sht')).toHaveText(T.demander);
      await expect(page.locator('#pg-s')).toHaveValue('');
      await photo(page, `ajout-sourate-${lang}`);
      await refuse(page, T.sourate);
      await page.click('#pg [data-act="pg-retour"]');
      await expect(page.locator('#sheet')).toBeHidden();
      expect((await kid(page)).s.tasks).toEqual(['csport']); // annulé : rien n'a changé
      await remettre('h');
      await page.selectOption('#pg-s', '87');
      await valider(page);
      await expect.poll(async () => (await kid(page)).s.tasks).toEqual(['csport', 'h']);
      expect((await kid(page)).s.mem).toEqual({n: 87, a: 1, b: 19});
      await remettre('j');
      await expect(page.locator('#sht')).toHaveText(T.reviser);
      await refuse(page, T.revision);
      await page.click('#pg-pick summary');
      await page.click('#pg [data-act="pg-sou"][data-n="112"]');
      await page.click('#pg [data-act="pg-sou"][data-n="1"]');
      await valider(page);
      await expect.poll(async () => (await kid(page)).s.rev.l).toEqual([112, 1]);
      await expect(page.locator('#r-t')).toHaveValue(lang === 'ar' ? 'المراجعة' : 'Révision');
      /* retirée puis remise : le choix est connu, rien n'est redemandé */
      await page.click('[data-act="tk-del"][data-id="h"]');
      await remettre('h');
      await expect.poll(async () => (await kid(page)).s.tasks).toEqual(['csport', 'j', 'h']);
      await expect(page.locator('#sheet')).toBeHidden();
    });

    test('nouveau plan : les sourates manquantes se choisissent avant de le créer', async ({page}) => {
      await ouvrir(page, famille([sansSourate('k1', 'Enfant A'), sansSourate('k2', 'Enfant B')]));
      await page.locator('.qui .kid').first().click();
      await enLangue(page, lang);
      await espaceParent(page, 'plans');
      await page.click('[data-act="plan-new"]');
      await page.check('[name="pl-tk"][value="h"]');
      await page.check('[name="pl-tk"][value="j"]');
      await page.check('[name="pl-kid"][value="k2"]');
      await page.click('[data-act="plan-add"]');
      await expect(page.locator('#toast')).toHaveText(T.part);
      await page.uncheck('[name="pl-kid"][value="k2"]');
      await page.click('[data-act="plan-add"]');
      await expect(page.locator('#sht')).toHaveText(T.plan);
      await page.selectOption('#pg-s', '78');
      await juz(page, 29);
      await valider(page);
      await expect.poll(async () => (await kid(page)).pl.length).toBe(1);
      const k = await kid(page);
      expect(k.s).toMatchObject({tasks: ['csport', 'h', 'j'], mem: {n: 78, a: 1, b: 40}});
      expect(k.s.rev).toMatchObject({t: 'Juz Tabârak', j: [29]});
      expect(k.pl[0].s).toMatchObject({tasks: ['csport'], rev: {l: []}}); // l'ancien plan n'a pas bougé
      expect((await kid(page, 1)).pl).toEqual([]);
    });

    test('téléphone : ajouter la mémorisation demande la sourate avant d’enregistrer', async ({page}) => {
      const rev = {t: 'Révision', auto: true, j: [], l: []};
      const {base, erreurs} = await monter(page, {lang, donnees: {tasks: ['l'], rev, jours: {}}});
      await ouvrirPlan(page, 'planhiver1');
      await expect(page.locator('.sfpl')).not.toContainText(HASHR);
      await page.click('[data-act="fa-pl-regle"][data-r="taches"]');
      const remettre = id => page.click(`#pln-vif [data-q="remettre"][data-id="${id}"]`);
      await remettre('h');
      await expect(page.locator('#sht')).toHaveText(T.demander);
      await page.click('#pg [data-act="pg-retour"]');
      await expect(page.locator('#pln-vif .tkf')).toHaveCount(1); // le brouillon revient, sans la mission
      await remettre('h');
      await refuse(page, T.sourate);
      await page.selectOption('#pg-s', '67');
      await photo(page, `telephone-sourate-${lang}`);
      await valider(page);
      await remettre('j');
      await juz(page, 30);
      await valider(page);
      await expect(page.locator('#pln-vif .tkf')).toHaveCount(3);
      expect(base.ecrits).toEqual([]);
      await page.click('#pln-form button[type=submit]');
      await expect(page.locator('#sheet')).toBeHidden();
      const {contenu} = ligneDe(base, 'planhiver1');
      expect(contenu).toMatchObject({
        tasks: ['l', 'h', 'j'],
        mem: {n: 67, a: 1, b: 30},
        rev: {t: 'Juz Amma'},
      });
      expect(erreurs).toEqual([]);
    });

    test('téléphone : un nouveau plan demande aussi la sourate', async ({page}) => {
      const {base} = await monter(page, {lang, donnees: {tasks: ['l'], jours: {}, frere: {tasks: ['l']}}});
      await page.click('[data-act="fa-pl-neuf"]');
      await page.fill('#pln-start', '2027-04-10');
      await page.fill('#pln-end', '2027-04-25');
      await page.check('[name="pln-tk"][value="h"]');
      await page.check('[name="pln-kid"]:not(:disabled)');
      await page.click('#pln-form button[type=submit]');
      await expect(page.locator('#pln-avis')).toHaveText(T.part);
      await page.uncheck('[name="pln-kid"]:not(:disabled)');
      const avant = base.lignes.length;
      await page.click('#pln-form button[type=submit]');
      await expect(page.locator('#sht')).toHaveText(T.demander);
      expect(base.lignes).toHaveLength(avant);
      await page.selectOption('#pg-s', '36');
      await expect(page.locator('#pg-b')).toHaveValue('60'); // 60 versets au plus
      await valider(page);
      await expect(page.locator('#sheet')).toBeHidden();
      expect(base.lignes).toHaveLength(avant + 1);
      expect(base.lignes.at(-1).contenu).toMatchObject({tasks: ['l', 'h'], mem: {n: 36, a: 1, b: 60}});
    });
  });

test('idées et tâche libre : elles s’ajoutent, se retirent et gardent leur nom dans les deux langues', async ({
  page,
}) => {
  await jusquAuProgramme(page, 'fr');
  await idee(page, 'sport').click();
  await idee(page, 'maths').click();
  await idee(page, 'dictee').click();
  await idee(page, 'dictee').click();
  await page.fill('#pg-nom', 'Piano');
  await page.press('#pg-nom', 'Enter');
  await expect(page.locator('#pg-nom')).toHaveValue('');
  await expect(page.locator('#pg .chip[aria-pressed="true"]')).toHaveText([
    'Mathématiques',
    'Sport',
    'Piano',
  ]);
  await page.fill('#pg-nom', 'Jardinage'); // écrite sans « Ajouter » : elle compte quand même
  await valider(page);
  await expect(page.locator('#sheet')).toBeHidden();
  const {s} = await kid(page);
  expect(s.tasks).toHaveLength(4);
  const libres = s.tasks.map(id => s.cust[id]);
  expect(libres.map(c => c.t)).toEqual(['Sport', 'Mathématiques', 'Piano', 'Jardinage']);
  expect(new Set(libres.map(c => c.col)).size).toBe(4);
  expect(s.rev.l).toEqual([]);
  await changerLangue(page, 'ar');
  await expect(page.locator('#panels')).toContainText('الرياضيات');
});

test('un prénom qui commence par une voyelle : aucun « de Adam »', async ({page}) => {
  await ouvrir(page, famille([enfant('k1', 'Adam')]));
  await espaceParent(page);
  await page.click('[data-act="kid-add"]');
  await page.fill('#kf-name', 'Inès');
  await page.click('#kf button[type=submit]');
  await expect(page.locator('#sht')).toHaveText('Inès : son programme');
  await expect(page.getByRole('button', {name: 'Même programme que pour Adam'})).toBeVisible();
  await expect(page.locator('#pg')).not.toContainText(/\b(de|que) (Adam|Inès)/);
});

test('premier lancement : l’écran est caché derrière, mais pas l’alerte des données illisibles', async ({
  page,
}) => {
  await ouvrir(page, 'abîmé');
  await expect(page.locator('#panels')).toBeHidden();
  await expect(page.locator('#alerte')).toBeVisible();
});

test('dix tâches au plus', async ({page}) => {
  await jusquAuProgramme(page, 'fr');
  for (const b of await page.locator('#pg .pgm').all()) await b.click();
  for (const k of ['arabe', 'lecture', 'maths', 'tables', 'dictee']) await idee(page, k).click();
  await idee(page, 'sport').click();
  await expect(page.locator('#toast')).toHaveText('10 tâches au plus.');
  await expect(page.locator('#pg [data-act="pg-idee"][aria-pressed="true"]')).toHaveCount(5);
});

test('« Retour » et le retour du téléphone : la fiche, puis les choix, sont gardés', async ({page}) => {
  await jusquAuProgramme(page, 'fr');
  await mission(page, 'h').click();
  await page.selectOption('#pg-s', '67');
  await page.goBack();
  await expect(page.locator('#ob-name')).toHaveValue('Enfant A');
  await expect(page.locator('#ob-pin2')).toHaveValue('1234');
  await page.goForward(); // la fiche se valide par son bouton
  await expect(page.locator('#ob')).toBeVisible();
  await page.click('#ob button[type=submit]');
  await expect(page.locator('#pg-s')).toHaveValue('67');
  await page.getByRole('button', {name: 'Retour', exact: true}).click();
  await expect(page.locator('#ob')).toBeVisible();
  await page.getByRole('button', {name: 'Retour', exact: true}).click();
  await expect(page.locator('#accueil')).toBeVisible();
});

test('après la création, le « retour » du téléphone quitte l’application', async ({page}) => {
  await ouvrir(page);
  await creerProfil(page);
  await expect.poll(async () => (await kid(page)).s.tasks).toEqual(['h', 'j', 'l', 'e', 'a']);
  await page.goBack();
  expect(page.url()).toBe('about:blank');
});
