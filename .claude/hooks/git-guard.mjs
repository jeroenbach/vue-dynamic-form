#!/usr/bin/env node
// Blocks git commands that change git state (staging, commits, pushes) in
// interactive sessions. The maintainer stages and commits themselves so they
// keep the working-tree overview. Autonomous sessions (cloud/CI) are exempt.

const MUTATING = new Set([
  'add', 'commit', 'push', 'stage', 'mv', 'rm', 'stash', 'reset', 'restore',
  'checkout', 'switch', 'merge', 'rebase', 'cherry-pick', 'revert', 'am', 'clean',
]);

// git global options that take a value and can precede the subcommand.
const VALUE_OPTS = new Set(['-C', '-c', '--git-dir', '--work-tree', '--namespace', '--exec-path']);

// Wrappers an agent plausibly puts in front of git.
const WRAPPERS = new Set(['command', 'env', 'xargs', 'sudo', 'nice', 'time']);

function findViolation(command) {
  // Split into simple segments; quotes are ignored on purpose: a false split
  // only makes the check stricter, never looser.
  const segments = command.split(/(?:\|\||&&|;|\||\n)/);
  for (const segment of segments) {
    const tokens = segment.trim().split(/\s+/).filter(Boolean);
    let i = 0;
    // Skip leading VAR=value assignments and wrapper commands.
    while (i < tokens.length && (/^[A-Z_][A-Z0-9_]*=/i.test(tokens[i]) || WRAPPERS.has(tokens[i])))
      i++;
    if (tokens[i] !== 'git')
      continue;
    i++;
    // Skip global options to reach the subcommand.
    while (i < tokens.length) {
      const t = tokens[i];
      if (VALUE_OPTS.has(t)) {
        i += 2;
        continue;
      }
      if (t.startsWith('-')) {
        i++;
        continue;
      }
      break;
    }
    const sub = tokens[i];
    if (sub && MUTATING.has(sub))
      return sub;
  }
  return null;
}

let raw = '';
process.stdin.on('data', d => raw += d);
process.stdin.on('end', () => {
  const autonomous = process.env.CLAUDE_CODE_REMOTE === 'true'
    || process.env.CI === 'true'
    || process.env.GITHUB_ACTIONS === 'true';
  if (autonomous)
    process.exit(0);

  let input;
  try {
    input = JSON.parse(raw || '{}');
  }
  catch {
    process.exit(0);
  }
  if (input.tool_name !== 'Bash')
    process.exit(0);

  const command = (input.tool_input && input.tool_input.command) || '';
  const sub = findViolation(command);
  if (sub) {
    process.stderr.write(
      `Blocked: "git ${sub}" changes git state. This is an interactive session: the maintainer stages, commits, and manages git themselves. Leave all changes in the working tree; read-only git (status, diff, log, show) is fine.`,
    );
    process.exit(2);
  }
  process.exit(0);
});
