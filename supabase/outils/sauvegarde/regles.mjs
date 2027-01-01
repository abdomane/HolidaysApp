// Ce que l'outil accepte ou refuse : l'adresse de la base, l'ordinateur, le dossier, l'âge d'un export. Sans base.
import {existsSync, realpathSync} from 'node:fs';
import {basename, dirname, join, resolve, sep} from 'node:path';
import {PROJETS} from '../../../src/sync/supabase/projets.js';
import {Refus} from './coffre.mjs';

const LOCALES = ['127.0.0.1', 'localhost', '[::1]'];
const refDe = projet => new URL(projet.url).hostname.split('.')[0];

/* L'adresse copiée dans Supabase (« Connect », « Session pooler »), sans le mot de passe. */
export function lireAdresse(texte) {
  let u;
  try {
    u = new URL(texte.trim());
  } catch {
    throw new Refus('Adresse illisible. Elle commence par « postgresql:// ».');
  }
  if (!['postgresql:', 'postgres:'].includes(u.protocol))
    throw new Refus('Ce n’est pas l’adresse de la base. Elle commence par « postgresql:// ».');
  if (u.password && !/^\[[A-Z-]+\]$/.test(decodeURIComponent(u.password)))
    throw new Refus(
      'L’adresse contient un mot de passe. Laisse [YOUR-PASSWORD] à sa place : il sera demandé à part, sans s’afficher.',
    );
  const hote = u.hostname.toLowerCase();
  const utilisateur = decodeURIComponent(u.username);
  const port = u.port || '5432';
  if (u.pathname !== '/postgres') throw new Refus('L’adresse doit finir par « /postgres ».');
  if (LOCALES.includes(hote)) return {hote, port, utilisateur, locale: true, projet: 'local'};
  if (port === '6543')
    throw new Refus(
      'C’est l’adresse « Transaction pooler ». Prends celle de « Session pooler » (port 5432).',
    );
  const ref =
    /^[a-z0-9-]+\.pooler\.supabase\.com$/.test(hote) && /^postgres\.([a-z]{20})$/.exec(utilisateur)?.[1];
  if (!ref || port !== '5432')
    throw new Refus(
      'Ce n’est pas une adresse « Session pooler » de Supabase. Recopie-la depuis « Connect ».',
    );
  const projet = Object.keys(PROJETS).find(nom => refDe(PROJETS[nom]) === ref) ?? 'inconnu';
  return {hote, port, utilisateur, locale: false, projet};
}

const EXPLICATIONS = [
  [/too many authentication failures/i, 'Trop d’essais avec un mauvais mot de passe. Attends une heure.'],
  [/password authentication|wrong password|SASL/i, 'Mot de passe de la base refusé.'],
  [
    /certificate|SSL error|not support SSL/i,
    'Le serveur n’a pas prouvé qu’il est bien Supabase : je ne lui ai pas donné le mot de passe. Arrête-toi là.',
  ],
  [
    /closed (the connection )?unexpectedly|terminating connection|connection reset/i,
    'La connexion a été coupée.',
  ],
  [
    /translate host name|unreachable|timeout|timed out|refused/i,
    'La base ne répond pas : réseau, ou projet en pause.',
  ],
  [/tenant|project not found/i, 'Supabase ne reconnaît pas ce projet. Recopie l’adresse depuis « Connect ».'],
  [/server version mismatch/i, 'La base est plus récente que l’outil : il faut mettre l’outil à jour.'],
];
/* Ce que dit PostgreSQL, en une phrase pour le propriétaire. */
export const expliquer = message =>
  EXPLICATIONS.find(([motif]) => motif.test(message))?.[1] ?? 'La lecture de la base a échoué.';

/* La vérification ne reçoit qu'un fichier : jamais l'adresse d'une base. */
export function refuserCible(arguments_) {
  if (arguments_.length > 1 || arguments_.some(a => /:\/\/|@|^--|\.supabase\.|^[\w.-]+:\d+$/.test(a)))
    throw new Refus(
      'La vérification se fait seulement dans une base jetable, sur cet ordinateur. Donne le fichier, rien d’autre.',
    );
}

/* Docker peut piloter un autre ordinateur : le mot de passe et les données partiraient chez lui. */
export function refuserDockerDistant(adresse) {
  const ici =
    /^(unix:\/\/\/|npipe:\/\/\/\/\.\/)/.test(adresse) ||
    /^tcp:\/\/(127\.0\.0\.1|localhost|\[::1\])(:\d+)?$/.test(adresse);
  if (!ici)
    throw new Refus(`Docker ne tourne pas sur cet ordinateur (${adresse || 'adresse inconnue'}). J’arrête.`);
}

const SYNCHRO =
  /^(onedrive|dropbox|google ?drive|mon drive|my drive|icloud ?drive|nextcloud|owncloud|kdrive|proton ?drive|mega)\b/i;

/* Refuse un dossier d'un dépôt Git. Rend le nom du service si le dossier est synchronisé, sinon null. */
export function controlerDossier(dossier, env = process.env) {
  // le dossier peut ne pas exister encore ; un raccourci (lien) est suivi jusqu'au vrai dossier
  let existant = resolve(dossier);
  const reste = [];
  while (!existsSync(existant) && dirname(existant) !== existant) {
    reste.unshift(basename(existant));
    existant = dirname(existant);
  }
  const vrai = join(existsSync(existant) ? realpathSync.native(existant) : existant, ...reste);
  for (let d = vrai; ; d = dirname(d)) {
    if (existsSync(join(d, '.git')))
      throw new Refus(`Ce dossier est dans un dépôt Git (${d}). Choisis un dossier en dehors.`);
    if (dirname(d) === d) break;
  }
  const dans = racine =>
    racine && (vrai + sep).toLowerCase().startsWith((resolve(racine) + sep).toLowerCase());
  if ([env.OneDrive, env.OneDriveConsumer, env.OneDriveCommercial].some(dans)) return 'OneDrive';
  return vrai.split(sep).find(morceau => SYNCHRO.test(morceau)) ?? null;
}

// La politique promet un effacement « sous un mois au plus » (src/i18n/politique.js). Le compte, au pire, dans un
// mois de 28 jours : 7 jours pour effacer en ligne (contrôle chaque semaine), 14 jours de garde, 7 jours jusqu'au
// prochain export, où l'outil signale le fichier.
export const GARDE_JOURS = 14;

const minuit = d => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
export const ageEnJours = (date, maintenant = new Date()) =>
  Math.round((minuit(maintenant) - minuit(date)) / 86_400_000);
export const tropVieux = (date, maintenant) => ageEnJours(date, maintenant) >= GARDE_JOURS;

export const EXTENSION = '.sauvegarde';
export function nomDuFichier(projet, date) {
  const n = x => String(x).padStart(2, '0');
  const jour = [date.getFullYear(), n(date.getMonth() + 1), n(date.getDate())].join('-');
  return `zahrati-${projet}-${jour}-${n(date.getHours())}h${n(date.getMinutes())}m${n(date.getSeconds())}${EXTENSION}`;
}

/* Table par table : le nombre de lignes, puis l'empreinte de leur contenu. */
export function comparer(attendu, obtenu) {
  const noms = [...new Set([...Object.keys(attendu), ...Object.keys(obtenu)])].sort();
  return noms.map(table => {
    const [a, o] = [attendu[table], obtenu[table]];
    return {
      table,
      attendu: a?.n ?? null,
      obtenu: o?.n ?? null,
      ok: !!a && !!o && a.n === o.n && a.e === o.e,
    };
  });
}
