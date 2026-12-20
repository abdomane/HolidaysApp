// Faux Firebase Realtime Database en mémoire (interface REST). Un serveur par test.
import {createServer} from 'node:http';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,PUT,PATCH,DELETE,OPTIONS',
  'Access-Control-Allow-Headers': '*',
};

export async function demarrerFauxFirebase() {
  const base = {};
  const etat = {enPanne: false};
  const morceaux = chemin => chemin.split('/').filter(Boolean);
  const lire = chemin => morceaux(chemin).reduce((n, p) => n?.[p], base) ?? null;

  function ecrire(chemin, valeur) {
    const parties = morceaux(chemin);
    const derniere = parties.pop();
    let noeud = base;
    for (const p of parties) noeud = noeud[p] = typeof noeud[p] === 'object' && noeud[p] ? noeud[p] : {};
    if (valeur === null) delete noeud[derniere];
    else noeud[derniere] = valeur;
  }

  // Même garde-fou que les règles proposées : rien hors de familles/<clé d’au moins 20 caractères>.
  const autorise = chemin => {
    const [racine, cle] = morceaux(chemin);
    return racine === 'familles' && (cle?.length ?? 0) >= 20;
  };

  const serveur = createServer((requete, reponse) => {
    const repondre = (code, corps) => {
      reponse.writeHead(code, {...CORS, 'Content-Type': 'application/json'});
      reponse.end(code === 204 ? undefined : JSON.stringify(corps));
    };
    if (requete.method === 'OPTIONS') return repondre(204);
    const chemin = new URL(requete.url, 'http://local').pathname.replace(/\.json$/, '');
    let texte = '';
    requete.on('data', d => (texte += d));
    requete.on('end', () => {
      if (etat.enPanne) return repondre(503, {error: 'down'});
      if (!autorise(chemin)) return repondre(401, {error: 'Permission denied'});
      const corps = texte ? JSON.parse(texte) : null;
      if (requete.method === 'PUT') ecrire(chemin, corps);
      if (requete.method === 'DELETE') ecrire(chemin, null);
      if (requete.method === 'PATCH')
        for (const [k, v] of Object.entries(corps ?? {})) ecrire(`${chemin}/${k}`, v);
      repondre(200, requete.method === 'GET' ? lire(chemin) : corps);
    });
  });
  await new Promise(pret => serveur.listen(0, '127.0.0.1', pret));
  return {
    url: `http://127.0.0.1:${serveur.address().port}`,
    etat,
    famille: cle => lire(`familles/${cle}`),
    arreter: () => new Promise(fini => serveur.close(fini).closeAllConnections()),
  };
}
