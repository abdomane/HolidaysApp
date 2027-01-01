// Sauvegarde chiffrée de la base en ligne, à lancer par le propriétaire. Le guide : docs/SAUVEGARDE-DE-LA-BASE.md
//   node supabase/outils/sauvegarde.mjs exporter [dossier]
//   node supabase/outils/sauvegarde.mjs verifier [fichier]     (sans fichier : le dernier export)
//   node supabase/outils/sauvegarde.mjs liste [dossier]
//   node supabase/outils/sauvegarde.mjs effacer                (la base de vérification, pas les exports)
// Les mots de passe se tapent ici : jamais dans la commande, jamais affichés, jamais enregistrés.
import {closeSync, existsSync, openSync, readdirSync, readSync} from 'node:fs';
import {homedir} from 'node:os';
import {dirname, join, resolve} from 'node:path';
import {
  BASE_JETABLE,
  effacerBaseJetable,
  exporter,
  garderBaseJetable,
  ouvrirExport,
  preparerDocker,
  restaurer,
  toutArreter,
} from './sauvegarde/base.mjs';
import {controlerPhrase, dateDe, Refus} from './sauvegarde/coffre.mjs';
import {
  ageEnJours,
  comparer,
  controlerDossier,
  EXTENSION,
  GARDE_JOURS,
  lireAdresse,
  refuserCible,
  tropVieux,
} from './sauvegarde/regles.mjs';

const DOSSIER = join(homedir(), 'Sauvegardes-Zahrati');

/* Pose une question au clavier. Cachée : rien ne s'affiche, pas même des étoiles. */
function demander(question, {cache = false} = {}) {
  const {stdin, stdout} = process;
  if (!stdin.isTTY)
    throw new Refus('Lance cette commande dans un terminal : les réponses se tapent au clavier.');
  stdout.write(question);
  stdin.setRawMode(true);
  stdin.setEncoding('utf8');
  stdin.resume();
  return new Promise(ok => {
    let saisie = '';
    const montrer = texte => cache || stdout.write(texte);
    const lire = morceau => {
      if (morceau.startsWith('\x1b')) return; // flèches et autres touches spéciales
      for (const c of morceau) {
        if (c === '\x03') arreter();
        else if (c === '\r' || c === '\n') {
          stdin.off('data', lire);
          stdin.setRawMode(false);
          stdin.pause();
          stdout.write('\n');
          return ok(saisie);
        } else if (c === '\x7f' || c === '\b') {
          if (saisie) montrer('\b \b');
          saisie = [...saisie].slice(0, -1).join('');
        } else if (c >= ' ') {
          saisie += c;
          montrer(c);
        }
      }
    };
    stdin.on('data', lire);
  });
}

function arreter() {
  if (process.stdin.isTTY) process.stdin.setRawMode(false);
  console.log('\nArrêté. J’efface ce qui était en cours…');
  toutArreter();
  console.log('Aucun export n’a été gardé à moitié.');
  process.exit(130);
}

async function confirmer(question) {
  const reponse = (await demander(`${question} Tape « oui » pour continuer : `)).trim().toLowerCase();
  if (reponse !== 'oui') throw new Refus('Arrêté : tu n’as pas tapé « oui ».');
}

const jourDe = date => date.toLocaleDateString('fr-FR');
const depuis = jours => (jours <= 0 ? 'aujourd’hui' : jours === 1 ? 'hier' : `il y a ${jours} jours`);

/* Les exports d'un dossier, du plus récent au plus ancien. La date vient du fichier lui-même, pas de son nom. */
function exportsDe(dossier) {
  if (!existsSync(dossier)) return {complets: [], autres: []};
  const noms = readdirSync(dossier).filter(n => n.includes(EXTENSION));
  const lus = noms.map(nom => {
    const debut = Buffer.alloc(49);
    const f = openSync(join(dossier, nom), 'r');
    try {
      readSync(f, debut, 0, debut.length, 0);
    } finally {
      closeSync(f);
    }
    return {nom, date: nom.endsWith(EXTENSION) ? dateDe(debut) : null};
  });
  return {
    complets: lus.filter(e => e.date).sort((a, b) => b.date - a.date),
    autres: lus.filter(e => !e.date),
  };
}

function montrerListe(dossier) {
  const {complets, autres} = exportsDe(dossier);
  console.log(`\nExports dans ${dossier} :`);
  if (!complets.length) console.log('  aucun');
  for (const {nom, date} of complets)
    console.log(
      `  ${tropVieux(date) ? 'À SUPPRIMER' : 'à garder   '}  ${nom}  (${depuis(ageEnJours(date))})`,
    );
  for (const {nom} of autres)
    console.log(`  À SUPPRIMER  ${nom}  (export interrompu ou abîmé : inutilisable)`);
  const vieux = complets.filter(e => tropVieux(e.date));
  if (vieux.length)
    console.log(
      `\nUn export se garde moins de ${GARDE_JOURS} jours : la politique promet aux parents un effacement sous un mois.\n` +
        (vieux.length === complets.length
          ? 'Fais d’abord un nouvel export et vérifie-le. Ensuite, supprime les vieux fichiers'
          : 'Supprime toi-même ces fichiers') +
        ' (Maj + Suppr), partout où tu les as copiés. Je ne supprime rien.',
    );
}

async function commandeExporter([dossier = DOSSIER, ...trop]) {
  if (trop.length || /^-|:\/\//.test(dossier))
    throw new Refus('Après « exporter », donne seulement un dossier.');
  dossier = resolve(dossier);
  const synchro = controlerDossier(dossier);
  preparerDocker();
  if (synchro) {
    console.log(
      `\nAttention : ce dossier est copié en ligne par « ${synchro} ». Un fichier supprimé ici peut y rester.`,
    );
    await confirmer('Mieux vaut un autre dossier.');
  }
  console.log('\nDans Supabase : « Connect », puis « Session pooler ». Laisse [YOUR-PASSWORD] tel quel.');
  const source = lireAdresse(await demander('Adresse de la base : '));
  console.log(`Projet : ${source.projet.toUpperCase()}`);
  if (source.projet === 'inconnu') await confirmer('Ce n’est ni la production ni le projet de test.');
  console.log('\nLes trois réponses suivantes ne s’affichent pas : c’est normal.');
  const motDePasse = await demander('Mot de passe de la base : ', {cache: true});
  const phrase = await demander('Phrase secrète du fichier : ', {cache: true});
  controlerPhrase(phrase);
  if (phrase === motDePasse)
    throw new Refus('La phrase secrète doit être différente du mot de passe de la base.');
  if ((await demander('La même phrase, encore une fois : ', {cache: true})) !== phrase)
    throw new Refus('Les deux phrases sont différentes. Rien n’a été lu ni écrit.');

  console.log('\nLecture de la base, sans rien y changer…');
  const {fichier, inventaire, octets} = await exporter({source, motDePasse, phrase, dossier});
  const lignes = nom => inventaire.tables[nom]?.n ?? 0;
  console.log(`\nEXPORT RÉUSSI (${Math.ceil(octets / 1024).toLocaleString('fr-FR')} Ko, chiffré)`);
  console.log(`  ${fichier}`);
  console.log(
    `  ${lignes('auth.users')} comptes, ${lignes('public.familles')} familles, ${lignes('public.copies')} copies d’enfants`,
  );
  if (lignes('storage.objects'))
    console.log(
      `  ATTENTION : ${lignes('storage.objects')} fichiers de Storage existent et ne sont PAS dans l’export.`,
    );
  if (inventaire.horsExport.length)
    console.log(
      `  ATTENTION : tables PAS dans l’export, non vides ou illisibles : ${inventaire.horsExport.join(', ')}`,
    );
  montrerListe(dossier);
  const ou = dossier === DOSSIER ? '' : ` "${fichier}"`;
  console.log(`\nMaintenant, vérifie-le :\n  node supabase/outils/sauvegarde.mjs verifier${ou}`);
}

async function commandeVerifier(args) {
  refuserCible(args);
  const dernier = exportsDe(DOSSIER).complets[0];
  if (!args.length && !dernier) throw new Refus(`Aucun export dans ${DOSSIER}.`);
  const fichier = resolve(args[0] ?? join(DOSSIER, dernier.nom));
  if (!existsSync(fichier)) throw new Refus(`Fichier introuvable : ${fichier}`);
  preparerDocker();
  console.log(`\nFichier : ${fichier}`);
  const phrase = await demander('Phrase secrète du fichier (rien ne s’affiche) : ', {cache: true});
  const contenu = ouvrirExport(fichier, phrase);
  console.log('Phrase acceptée, fichier intact. Je le remonte dans une base jetable, sur cet ordinateur…');
  let lignes;
  try {
    lignes = comparer(contenu.inventaire.tables, (await restaurer(contenu)).tables);
  } catch (e) {
    effacerBaseJetable();
    throw e instanceof Refus
      ? e
      : new Refus(`VÉRIFICATION RATÉE : cet export ne se remonte pas.\n\n${e.message}`, {cause: e});
  }
  const montrees = lignes.filter(l => !l.ok || l.attendu);
  const large = Math.max(...montrees.map(l => l.table.length));
  console.log(`\n  ${'table'.padEnd(large)}  export  remonté`);
  for (const l of montrees)
    console.log(
      `  ${l.table.padEnd(large)}  ${String(l.attendu ?? '-').padStart(6)}  ${String(l.obtenu ?? '-').padStart(7)}  ` +
        (l.ok ? 'ok' : l.attendu === l.obtenu ? 'CONTENU DIFFÉRENT' : 'DIFFÉRENT'),
    );
  console.log(`  et ${lignes.length - montrees.length} tables vides des deux côtés`);
  const reussi = lignes.every(l => l.ok);
  console.log(
    reussi
      ? `\nVÉRIFICATION RÉUSSIE : l’export du ${jourDe(contenu.date)} se remonte en entier, comptes compris.`
      : '\nVÉRIFICATION RATÉE : il manque des lignes, ou leur contenu a changé. Ne compte pas sur ce fichier.',
  );
  if (!reussi) process.exitCode = 1;

  console.log('\nLa base de vérification contient de vraies données, en mémoire, sur cet ordinateur.');
  const reponse = await demander('Entrée pour l’effacer maintenant, ou « garder » : ');
  if (reponse.trim().toLowerCase() === 'garder') {
    garderBaseJetable();
    console.log(`Gardée (${BASE_JETABLE}). Pour l’effacer :\n  node supabase/outils/sauvegarde.mjs effacer`);
  } else if (effacerBaseJetable()) console.log('Base de vérification effacée.');
  montrerListe(dirname(fichier));
}

const COMMANDES = {
  exporter: commandeExporter,
  verifier: commandeVerifier,
  liste: ([dossier = DOSSIER]) => montrerListe(resolve(dossier)),
  effacer: () => {
    preparerDocker();
    console.log(
      effacerBaseJetable() ? 'Base de vérification effacée.' : 'Il n’y a pas de base de vérification.',
    );
  },
};

process.on('SIGINT', arreter);
process.on('SIGHUP', arreter); // fenêtre fermée
const [nom, ...args] = process.argv.slice(2);
try {
  if (!Object.hasOwn(COMMANDES, nom ?? ''))
    throw new Refus(
      `Commandes : ${Object.keys(COMMANDES).join(', ')}. Le guide : docs/SAUVEGARDE-DE-LA-BASE.md`,
    );
  await COMMANDES[nom](args);
} catch (e) {
  toutArreter();
  if (!(e instanceof Refus)) throw e;
  console.error(`\n${e.message}`);
  process.exitCode = 1;
}
