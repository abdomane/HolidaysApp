// Hook PreToolUse (Edit, Write) : demande confirmation avant de toucher aux règles métier figées.
// Les règles de src/core/ et les tests de caractérisation ne se modifient pas sans accord explicite
// (voir « Règles métier à ne jamais modifier sans accord explicite » dans CLAUDE.md).
let entree = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', morceau => (entree += morceau));
process.stdin.on('end', () => {
  let chemin = '';
  try {
    chemin = JSON.parse(entree).tool_input?.file_path ?? '';
  } catch {
    process.exit(0);
  }
  const normal = chemin.replaceAll('\\', '/');
  if (!/\/(src\/core|tests\/caracterisation)\//.test(normal)) process.exit(0);
  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: 'PreToolUse',
        permissionDecision: 'ask',
        permissionDecisionReason:
          'Ce fichier porte une règle métier figée (étoiles, pièces, malus, badges, défis) ou son test de ' +
          'caractérisation. CLAUDE.md demande un accord explicite du propriétaire avant de la modifier.',
      },
    }),
  );
});
