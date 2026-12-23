// Construit les deux versions que les tests utilisent : celle de main (dist-test) et celle de dev (dist-essai).
import {build} from 'vite';

for (const [projet, outDir, mode] of [
  ['production', 'dist-test', 'test'],
  ['test', 'dist-essai', 'production'],
]) {
  process.env.PROJET_SUPABASE = projet;
  await build({mode, build: {outDir}, logLevel: 'warn'});
  const admin = {outDir: `../../${outDir}/admin`};
  await build({mode, configFile: 'vite.admin.config.js', build: admin, logLevel: 'warn'});
}
