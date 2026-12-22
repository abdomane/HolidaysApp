// Hook PreToolUse (Bash, PowerShell) : demande confirmation avant tout ce qui écrit sur GitHub.
// `git push`, `gh pr create` et `gh pr merge` ne partent pas sans l'accord explicite du propriétaire
// (voir « Façon de travailler » dans CLAUDE.md). Le propriétaire crée lui-même les PR et les fusionne.
let entree = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', morceau => (entree += morceau));
process.stdin.on('end', () => {
  let commande = '';
  try {
    commande = JSON.parse(entree).tool_input?.command ?? '';
  } catch {
    process.exit(0);
  }
  // Options possibles entre le programme et le verbe : `git -C dossier push`, `gh -R depot pr merge`.
  const option = String.raw`(?:\s+-{1,2}[\w-]+(?:[= ](?!(?:push|pr)\b)\S+)?)*`;
  const motifs = [
    new RegExp(String.raw`(?:^|[\s;&|(])git${option}\s+push\b`),
    new RegExp(String.raw`(?:^|[\s;&|(])gh${option}\s+pr\s+(?:create|merge)\b`),
  ];
  if (!motifs.some(motif => motif.test(commande))) process.exit(0);
  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: 'PreToolUse',
        permissionDecision: 'ask',
        permissionDecisionReason:
          'Cette commande écrit sur GitHub (push, création ou fusion de pull request). CLAUDE.md demande ' +
          "l'accord explicite du propriétaire à chaque fois.",
      },
    }),
  );
});
