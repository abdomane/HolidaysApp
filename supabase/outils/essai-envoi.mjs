// ESSAI de l'envoi d'une tablette et de la lecture par le parent, avec les vrais modules de l'application et des
// enfants fabriqués. Vise le projet de TEST, jamais la production. À lancer par le propriétaire, depuis le dépôt :
//   node supabase/outils/essai-envoi.mjs
// L'adresse et le mot de passe du parent sont demandés ici : ni affichés, ni enregistrés.
// Base locale : ESSAI_URL=http://127.0.0.1:54321, avec ESSAI_CLE, ESSAI_MAIL et ESSAI_PASSE.
import {createInterface} from 'node:readline';
import {copieEnfant} from '../../src/core/copie.js';
import {normStore} from '../../src/state/schema.js';
import {connexion} from '../../src/sync/supabase/client.js';
import {compteParent} from '../../src/sync/supabase/compte-parent.js';
import {envoi} from '../../src/sync/supabase/envoi.js';
import {liaison} from '../../src/sync/supabase/liaison.js';
import {reglagesEnLigne} from '../../src/sync/supabase/reglages.js';
import {PROJETS} from '../../src/sync/supabase/projets.js';
import {enfants} from '../../tests/support/serveur-parent.js';

const {ESSAI_URL: local, ESSAI_CLE, ESSAI_MAIL, ESSAI_PASSE} = process.env;
if (local && !/^http:\/\/127\.0\.0\.1:\d+$/.test(local)) throw new Error('ESSAI_URL : base locale seulement');
const projet = local ? {url: local, cle: ESSAI_CLE} : PROJETS.test;
// des enfants neufs à chaque essai : une ligne de `reglages` ne s'efface pas, elle se désactive
const essai = Date.now().toString(36);
const [AINE, CADET] = [`essaiAine${essai}`, `essaiCadet${essai}`];
const GIDS = [AINE, CADET];

const saisir = (question, cache) =>
  new Promise(ok => {
    const rl = createInterface({input: process.stdin, output: process.stdout, terminal: true});
    if (cache) rl._writeToOutput = s => s.includes(question) && rl.output.write(question);
    rl.question(question, reponse => {
      rl.close();
      if (cache) process.stdout.write('\n');
      ok(reponse);
    });
  });
let echecs = 0;
const constater = (ok, quoi, detail = '') => {
  if (!ok) echecs++;
  console.log(
    `${ok ? 'OK   ' : 'ÉCHEC'}  ${quoi}${ok || detail === '' ? '' : `  (${JSON.stringify(detail)})`}`,
  );
};
// chaque appareil a sa propre mémoire : rien n'est écrit sur le disque
const memoire = () => {
  const m = new Map();
  return {getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: k => m.delete(k)};
};
const trier = v => {
  if (!v || typeof v !== 'object') return v;
  if (Array.isArray(v)) return v.map(trier);
  const cles = Object.keys(v).sort();
  return Object.fromEntries(cles.map(k => [k, trier(v[k])]));
};
const pareil = (x, y) => JSON.stringify(trier(x)) === JSON.stringify(trier(y));

console.log(local ? 'Base LOCALE' : 'Projet de TEST');
const mail = local ? ESSAI_MAIL : (await saisir('Adresse du compte parent : ')).trim();
const passe = local ? ESSAI_PASSE : await saisir('Mot de passe (invisible) : ', true);

const telephone = memoire();
const compte = compteParent(projet, {coffre: () => telephone});
const entree = await compte.connecter(mail, passe);
constater(entree.ok, 'le parent se connecte comme dans l’application', entree.raison);
if (!entree.ok) process.exit(1);
const parent = connexion(projet, {coffre: () => telephone});
const accorde = await compte.donnerAccord();
constater(accorde.ok && (await compte.lire()).accord === 'donne', 'il donne l’accord de sa famille', accorde);
if (!accorde.ok) process.exit(1);
const code = async () => (await compte.creerCode()).code;

const store = normStore({v: 3, pin: '9876', kids: enfants().map((k, i) => ({...k, gid: GIDS[i]}))});
const [aine, cadet] = store.kids;
const tablettes = [];
const tablette = async gids => {
  const boite = memoire();
  const t = liaison(projet, {coffre: () => boite});
  const r = await t.relier(await code(), gids);
  if (t.etat()) tablettes.push(t.etat().appareil);
  const reglages = reglagesEnLigne(t, {coffre: () => boite});
  const e = envoi(t, () => store, {dans: () => 1, annuler: () => {}, reglages});
  return {ok: r.ok, r, e, reglages};
};
const lus = async () => {
  const r = await compte.lire();
  return (r.enfants || []).filter(e => GIDS.includes(e.gid));
};
const lu = async gid => (await lus()).find(e => e.gid === gid);

try {
  const t1 = await tablette(GIDS);
  constater(t1.ok, 'une tablette est reliée pour deux enfants', t1.r);
  await t1.e.maintenant();
  constater(t1.e.etat().erreur === '' && t1.e.etat().le > 0, 'les deux copies partent', t1.e.etat());

  const famille = await lus();
  constater(famille.length === 2 && famille.every(e => e.kid && e.relie), 'le parent lit ses deux enfants');
  const brut = await parent.rest('copies?select=contenu&enfant_gid=eq.' + AINE);
  const contenu = brut.donnees?.[0]?.contenu;
  constater(pareil(contenu, copieEnfant(aine, store).contenu), 'le contenu lu est exactement celui envoyé');
  constater(!JSON.stringify(contenu ?? '9876').includes('9876'), 'le code parent n’y est pas');

  aine.bonus += 5;
  await t1.e.maintenant();
  constater((await lu(AINE))?.kid?.bonus === aine.bonus, 'un changement arrive chez le parent');

  // le parent répond à tout ce qui attend ; la tablette doit recevoir chaque réponse et l'appliquer
  const cibles = {
    habitude: aine.ba.req.find(q => q.h)?.id,
    action: aine.ba.req.find(q => !q.h)?.id,
    conversion: aine.ba.creq[0]?.id,
    recompense: aine.rw.req[0]?.id,
  };
  for (const [type, cible] of Object.entries(cibles)) {
    const r = await compte.repondre({gid: AINE, type, decision: 'accepter', cibles: [cible]});
    constater(r.ok, `le parent accepte : ${type}`, r);
  }
  await t1.e.maintenant();
  const enAttente = [...aine.ba.req, ...aine.ba.creq, ...aine.rw.req].map(q => q.id);
  const oubliees = Object.keys(cibles).filter(type => enAttente.includes(cibles[type]));
  constater(oubliees.length === 0, 'la tablette applique les quatre réponses', oubliees);
  const encore = (await compte.lire()).demandes.filter(d => d.enfant_gid === AINE);
  constater(encore.length === 0, 'et le parent ne les voit plus en attente', encore);

  // les listes : chacun modifie de son côté, puis les deux doivent dire la même chose
  const GENRE = 'habitude';
  const enLigne = async id =>
    ((await compte.lire()).reglages || []).find(l => l.enfant_gid === AINE && l.local_id === id);
  const surTablette = id => aine.ha.list.find(h => h.id === id);
  const ecrire = (id, version, contenu, actif = true) =>
    compte.ecrireReglage({gid: AINE, genre: GENRE, id, version, contenu, actif});
  const premiere = aine.ha.list[0].id;
  const l0 = await enLigne(premiere);
  constater(!!l0, 'la tablette a mis ses listes en ligne', l0);
  if (l0) {
    const change = await ecrire(premiere, l0.version, {...l0.contenu, c: 7});
    const ajout = await ecrire('essaiHab1', 0, {t: 'Arroser', a: 'سقي النبات', c: 2, i: '⭐', o: 20});
    constater(change.ok && ajout.ok, 'le parent modifie une habitude et en ajoute une', [change, ajout]);
    const vieille = await ecrire(premiere, l0.version, {...l0.contenu, c: 9});
    constater(vieille.raison === 'change', 'une version dépassée est refusée', vieille);
    await t1.e.maintenant();
    const recu = [surTablette(premiere)?.c, surTablette('essaiHab1')?.t];
    constater(pareil(recu, [7, 'Arroser']), 'la tablette reçoit les deux', recu);
    surTablette('essaiHab1').c = 5;
    await t1.e.maintenant();
    const monte = await enLigne('essaiHab1');
    constater(
      monte?.contenu.c === 5 && monte.modifie_depuis === 'tablette',
      'et le parent son changement',
      monte,
    );
    const retire = await ecrire('essaiHab1', monte?.version, monte?.contenu, false);
    await t1.e.maintenant();
    constater(
      retire.ok && !surTablette('essaiHab1'),
      'une suppression du parent arrive sur la tablette',
      retire,
    );
    const pris = aine.ha.list.length;
    for (let i = pris; i < 8; i++) await ecrire(`essaiPlein${i}`, 0, {t: `H${i}`, c: 1, i: '⭐', o: 30 + i});
    const trop = await ecrire('essaiTrop1', 0, {t: 'De trop', c: 1, i: '⭐', o: 50});
    constater(trop.raison === 'pleine', 'la neuvième habitude est refusée : liste pleine', trop);
  }

  // les malus : une seule liste pour la famille (ceux de départ y restent après l'essai)
  const MALUS = `essaiMalus${essai}`;
  const malusEnLigne = async () =>
    (await compte.lire()).reglages?.find(l => l.enfant_gid === 'FAMILLE' && l.local_id === MALUS);
  const ecrireMalus = (version, contenu, actif = true) =>
    compte.ecrireReglage({gid: 'FAMILLE', genre: 'motif', id: MALUS, version, contenu, actif});
  const malusIci = () => store.mty.find(m => m.id === MALUS);
  const pose = await ecrireMalus(0, {t: 'Retard', a: 'تأخر', c: 3, o: 40});
  await t1.e.maintenant();
  constater(pose.ok && malusIci()?.v === 3, 'un malus ajouté par le parent arrive sur la tablette', pose);
  if (malusIci()) malusIci().v = 4;
  await t1.e.maintenant();
  const vu = await malusEnLigne();
  constater(vu?.contenu.c === 4, 'le parent voit le malus changé sur la tablette', vu);
  const ote = await ecrireMalus(vu?.version, vu?.contenu, false);
  await t1.e.maintenant();
  constater(ote.ok && !malusIci(), 'supprimé par le parent, il quitte la tablette', ote);

  const t2 = await tablette([AINE]);
  constater(t2.ok, 'une seconde tablette reprend l’aîné', t2.r);
  aine.bonus++;
  cadet.bonus++;
  await t1.e.maintenant();
  constater(pareil(t1.e.etat().refus, [AINE]), 'la première est refusée pour lui seul', t1.e.etat());
  constater((await lu(CADET))?.kid?.bonus === cadet.bonus, 'et envoie encore le cadet');

  const listees = (await compte.lire()).tablettes || [];
  const enfantsDe = id => listees.find(t => t.id === id)?.enfants;
  const justes = pareil(enfantsDe(tablettes[0]), [CADET]) && pareil(enfantsDe(tablettes[1]), [AINE]);
  constater(justes, 'le parent voit chaque tablette avec son enfant');
  const retrait = await compte.retirer(tablettes[0]);
  const restantes = (await compte.lire()).tablettes || [];
  constater(
    retrait.ok && !restantes.some(t => t.id === tablettes[0]),
    'il en retire une, elle quitte la liste',
    retrait,
  );
  cadet.bonus++;
  await t1.e.maintenant();
  constater(t1.e.etat().refus.includes(CADET), 'la tablette retirée ne peut plus rien envoyer', t1.e.etat());

  // supprimer un enfant en ligne : tout disparaît là-bas, sa tablette garde tout et ne peut plus rien envoyer
  const t3 = await tablette([CADET]);
  await t3.e.maintenant();
  constater(!!(await lu(CADET)), 'une troisième tablette suit le cadet', t3.r);
  const listesCadet = JSON.stringify([cadet.rw.list, cadet.ha.list, cadet.ba.list]);
  constater((await compte.effacerEnfant(CADET)).ok, 'le parent supprime le cadet en ligne');
  constater((await compte.effacerEnfant(CADET)).ok, 'recommencer ne dérange rien');
  cadet.bonus++;
  await t3.e.maintenant();
  await t3.e.maintenant();
  constater(pareil(t3.e.etat().refus, [CADET]), 'sa tablette ne peut plus rien envoyer', t3.e.etat());
  const listesApres = JSON.stringify([cadet.rw.list, cadet.ha.list, cadet.ba.list]);
  constater(listesApres === listesCadet, 'elle garde ses listes');
  const lignesDe = table => parent.rest(`${table}?select=enfant_gid&enfant_gid=eq.${CADET}`);
  const lignes = await Promise.all(['copies', 'demandes', 'reglages', 'appareil_enfants'].map(lignesDe));
  constater(
    lignes.every(r => r.ok && r.donnees.length === 0),
    'il ne reste aucune ligne de lui',
  );
  constater(!!(await lu(AINE)), 'l’aîné est toujours là');

  // la demande de retrait enlève TOUTES les tablettes de la famille : seulement s'il n'y a que celles de l'essai
  if (restantes.every(t => tablettes.includes(t.id))) {
    const oubli = await compte.demanderRetrait();
    const apres = await compte.lire();
    constater(oubli.ok && apres.accord === 'retrait', 'il demande le retrait de son accord', oubli);
    aine.bonus++;
    await t2.e.maintenant();
    constater(t2.e.etat().refus.includes(AINE), 'plus aucune tablette ne peut envoyer', t2.e.etat());
    constater(!(await compte.creerCode()).ok, 'et plus aucun code ne peut être créé');
    await compte.donnerAccord();
    constater((await compte.lire()).accord === 'donne', 'il peut redonner son accord');
  } else console.log('--     retrait de l’accord non essayé : une autre tablette est reliée à cette famille');
} finally {
  // ménage : les tablettes d'essai sont retirées, les copies d'essai effacées, puis on vérifie
  const corps = {retire_le: new Date().toISOString()};
  for (const id of tablettes) await parent.rest(`appareils?id=eq.${id}`, {methode: 'PATCH', corps});
  await parent.rest(`copies?enfant_gid=in.(${GIDS.join(',')})`, {methode: 'DELETE'});
  await parent.rest(`reglages?enfant_gid=in.(${GIDS.join(',')})&actif=is.true`, {
    methode: 'PATCH',
    corps: {actif: false},
  });
  const listes = await parent.rest(
    `reglages?select=local_id&actif=is.true&enfant_gid=in.(${GIDS.join(',')})`,
  );
  const reste = await parent.rest(`copies?select=enfant_gid&enfant_gid=in.(${GIDS.join(',')})`);
  const actives = await parent.rest(`appareils?select=id&retire_le=is.null&id=in.(${tablettes.join(',')})`);
  const vides = reste.donnees?.length === 0 && listes.donnees?.length === 0;
  const propre = vides && (!tablettes.length || actives.donnees?.length === 0);
  constater(propre, 'ménage : aucune copie, liste ou tablette d’essai active');
  await compte.deconnecter();
}

console.log(echecs ? `\n${echecs} échec(s).` : '\nTout est conforme.');
process.exit(echecs ? 1 : 0);
