import type { GitState, ParsedCommand, CommandResult } from '../types';
import { errorResult } from '../errors';
import { currentBranch, resolveHEAD } from '../GitRepository';

export function status(state: GitState, _cmd: ParsedCommand): CommandResult {
  if (!state.initialised) return errorResult(state, 'not a git repository', 'status');

  const branch = currentBranch(state);
  const head = resolveHEAD(state);
  const lines: string[] = [];

  if (branch) {
    if (!head) {
      lines.push(`On branch ${branch}`);
      lines.push('');
      lines.push('No commits yet');
    } else {
      lines.push(`On branch ${branch}`);
    }
  } else {
    lines.push(`HEAD detached at ${head?.slice(0, 7) ?? 'unknown'}`);
  }

  const staged = Object.keys(state.stagingArea.entries);
  const unstaged = Object.values(state.workingTree).filter(
    (f) => f.status === 'modified' || f.status === 'deleted',
  );
  const untracked = Object.values(state.workingTree).filter((f) => f.status === 'untracked');

  if (staged.length === 0 && unstaged.length === 0 && untracked.length === 0) {
    lines.push('nothing to commit, working tree clean');
  } else {
    if (staged.length > 0) {
      lines.push('');
      lines.push('Changes to be committed:');
      lines.push('  (use "git restore --staged <file>..." to unstage)');
      for (const f of staged) {
        lines.push(`\tnew file:   ${f}`);
      }
    }
    if (unstaged.length > 0) {
      lines.push('');
      lines.push('Changes not staged for commit:');
      for (const f of unstaged) {
        lines.push(`\tmodified:   ${f.path}`);
      }
    }
    if (untracked.length > 0) {
      lines.push('');
      lines.push('Untracked files:');
      lines.push('  (use "git add <file>..." to include in what will be committed)');
      for (const f of untracked) {
        lines.push(`\t${f.path}`);
      }
    }
  }

  return {
    success: true,
    output: lines.map((text) => ({ kind: 'stdout' as const, text })),
    nextState: state,
    commandName: 'status',
  };
}
