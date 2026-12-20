// Extrait le script en ligne de index.html en conservant les numéros de ligne.
import {readFileSync} from 'node:fs';

export function extraireScript(chemin = 'index.html') {
  const html = readFileSync(chemin, 'utf8');
  const debut = html.indexOf('<script>');
  const fin = html.lastIndexOf('</script>');
  if (debut < 0 || fin < debut) throw new Error(`Script introuvable dans ${chemin}`);
  const lignesAvant = html.slice(0, debut).split('\n').length - 1;
  return '\n'.repeat(lignesAvant) + html.slice(debut + '<script>'.length, fin);
}
