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
import {PROJETS} from '../../src/sync/supabase/projets.js';
import {enfants} from '../../tests/support/serveur-parent.js';

const {ESSAI_URL: local, ESSAI_CLE, ESSAI_MAIL, ESSAI_PASSE} = process.env;
if (local && !/^http:\/\/127\.0\.0\.1:\d+$/.test(local)) throw new Error('ESSAI_URL : base locale seulement');
const projet = local ? {url: local, cle: ESSAI_CLE} : PROJETS.test;
const GIDS = ['essaiAine', 'essaiCadet'];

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
  return {ok: r.ok, r, e: envoi(t, () => store, {dans: () => 1, annuler: () => {}})};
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
  const brut = await parent.rest('copies?select=contenu&enfant_gid=eq.essaiAine');
  const contenu = brut.donnees?.[0]?.contenu;
  constater(pareil(contenu, copieEnfant(aine, store).contenu), 'le contenu lu est exactement celui envoyé');
  constater(!JSON.stringify(contenu ?? '9876').includes('9876'), 'le code parent n’y est pas');

  aine.bonus += 5;
  await t1.e.maintenant();
  constater((await lu('essaiAine'))?.kid?.bonus === aine.bonus, 'un changement arrive chez le parent');

  // le parent répond à tout ce qui attend ; la tablette doit recevoir chaque réponse et l'appliquer
  const cibles = {
    habitude: aine.ba.req.find(q => q.h)?.id,
    action: aine.ba.req.find(q => !q.h)?.id,
    conversion: aine.ba.creq[0]?.id,
    recompense: aine.rw.req[0]?.id,
  };
  for (const [type, cible] of Object.entries(cibles)) {
    const r = await compte.repondre({gid: 'essaiAine', type, decision: 'accepter', cibles: [cible]});
    constater(r.ok, `le parent accepte : ${type}`, r);
  }
  await t1.e.maintenant();
  const enAttente = [...aine.ba.req, ...aine.ba.creq, ...aine.rw.req].map(q => q.id);
  const oubliees = Object.keys(cibles).filter(type => enAttente.includes(cibles[type]));
  constater(oubliees.length === 0, 'la tablette applique les quatre réponses', oubliees);
  const encore = (await compte.lire()).demandes.filter(d => d.enfant_gid === 'essaiAine');
  constater(encore.length === 0, 'et le parent ne les voit plus en attente', encore);

  const t2 = await tablette(['essaiAine']);
  constater(t2.ok, 'une seconde tablette reprend l’aîné', t2.r);
  aine.bonus++;
  cadet.bonus++;
  await t1.e.maintenant();
  constater(pareil(t1.e.etat().refus, ['essaiAine']), 'la première est refusée pour lui seul', t1.e.etat());
  constater((await lu('essaiCadet'))?.kid?.bonus === cadet.bonus, 'et envoie encore le cadet');

  const listees = (await compte.lire()).tablettes || [];
  const enfantsDe = id => listees.find(t => t.id === id)?.enfants;
  const justes =
    pareil(enfantsDe(tablettes[0]), ['essaiCadet']) && pareil(enfantsDe(tablettes[1]), ['essaiAine']);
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
  constater(
    t1.e.etat().refus.includes('essaiCadet'),
    'la tablette retirée ne peut plus rien envoyer',
    t1.e.etat(),
  );

  // la demande de retrait enlève TOUTES les tablettes de la famille : seulement s'il n'y a que celles de l'essai
  if (restantes.every(t => tablettes.includes(t.id))) {
    const oubli = await compte.demanderRetrait();
    const apres = await compte.lire();
    constater(oubli.ok && apres.accord === 'retrait', 'il demande le retrait de son accord', oubli);
    aine.bonus++;
    await t2.e.maintenant();
    constater(t2.e.etat().refus.includes('essaiAine'), 'plus aucune tablette ne peut envoyer', t2.e.etat());
    constater(!(await compte.creerCode()).ok, 'et plus aucun code ne peut être créé');
    await compte.donnerAccord();
    constater((await compte.lire()).accord === 'donne', 'il peut redonner son accord');
  } else console.log('--     retrait de l’accord non essayé : une autre tablette est reliée à cette famille');
} finally {
  // ménage : les tablettes d'essai sont retirées, les copies d'essai effacées, puis on vérifie
  const corps = {retire_le: new Date().toISOString()};
  for (const id of tablettes) await parent.rest(`appareils?id=eq.${id}`, {methode: 'PATCH', corps});
  await parent.rest(`copies?enfant_gid=in.(${GIDS.join(',')})`, {methode: 'DELETE'});
  const reste = await parent.rest(`copies?select=enfant_gid&enfant_gid=in.(${GIDS.join(',')})`);
  const actives = await parent.rest(`appareils?select=id&retire_le=is.null&id=in.(${tablettes.join(',')})`);
  const propre = reste.donnees?.length === 0 && (!tablettes.length || actives.donnees?.length === 0);
  constater(propre, 'ménage : aucune copie d’essai, aucune tablette d’essai active');
  await compte.deconnecter();
}

console.log(echecs ? `\n${echecs} échec(s).` : '\nTout est conforme.');
process.exit(echecs ? 1 : 0);
