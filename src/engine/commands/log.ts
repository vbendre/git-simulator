import type { GitState, ParsedCommand, CommandResult } from '../types';
import { errorResult } from '../errors';
import { resolveHEAD, getLinearHistory } from '../GitRepository';

export function log(state: GitState, cmd: ParsedCommand): CommandResult {
  if (!state.initialised) return errorResult(state, 'not a git repository', 'log');

  const headSHA = resolveHEAD(state);
  if (!headSHA) {
    return {
      success: true,
      output: [{ kind: 'info', text: 'fatal: your current branch does not have any commits yet' }],
      nextState: state,
      commandName: 'log',
    };
  }

  const oneline = cmd.flags['oneline'] === true;
  const maxCount = cmd.flags['n'] ? parseInt(cmd.flags['n'] as string, 10) : 20;
  const history = getLinearHistory(state, headSHA).slice(0, maxCount);

  const lines = history.flatMap((c) => {
    if (oneline) {
      return [{ kind: 'stdout' as const, text: `\u001b[33m${c.sha.slice(0, 7)}\u001b[0m ${c.message}` }];
    }
    const date = new Date(c.timestamp).toLocaleString();
    return [
      { kind: 'stdout' as const, text: `commit ${c.sha}` },
      { kind: 'stdout' as const, text: `Author: ${c.author}` },
      { kind: 'stdout' as const, text: `Date:   ${date}` },
      { kind: 'stdout' as const, text: '' },
      { kind: 'stdout' as const, text: `    ${c.message}` },
      { kind: 'stdout' as const, text: '' },
    ];
  });

  return { success: true, output: lines, nextState: state, commandName: 'log' };
}
