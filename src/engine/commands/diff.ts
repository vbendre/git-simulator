import type { GitState, ParsedCommand, CommandResult } from '../types';
import { errorResult } from '../errors';
import { resolveHEAD, getCommitTree } from '../GitRepository';

export function diff(state: GitState, cmd: ParsedCommand): CommandResult {
  if (!state.initialised) return errorResult(state, 'not a git repository', 'diff');

  const isCached = cmd.flags['cached'] === true || cmd.flags['staged'] === true;
  const lines: { kind: 'stdout'; text: string }[] = [];

  if (isCached) {
    // Diff staging area vs last commit
    const headSHA = resolveHEAD(state);
    const committedEntries = headSHA ? getCommitTree(state, headSHA) : [];
    const committedMap = Object.fromEntries(committedEntries.map((e) => [e.name, e.blobSHA]));
    const staged = state.stagingArea.entries;

    const allFiles = new Set([...Object.keys(committedMap), ...Object.keys(staged)]);
    for (const f of allFiles) {
      if (staged[f] !== committedMap[f]) {
        lines.push({ kind: 'stdout', text: `diff --git a/${f} b/${f}` });
        if (!committedMap[f]) {
          lines.push({ kind: 'stdout', text: `new file: ${f}` });
        } else if (!staged[f]) {
          lines.push({ kind: 'stdout', text: `deleted: ${f}` });
        } else {
          lines.push({ kind: 'stdout', text: `modified: ${f}` });
        }
      }
    }
  } else {
    // Diff working tree vs staging area
    for (const file of Object.values(state.workingTree)) {
      if (file.status === 'modified' || file.status === 'deleted') {
        lines.push({ kind: 'stdout', text: `diff --git a/${file.path} b/${file.path}` });
        lines.push({ kind: 'stdout', text: `modified: ${file.path}` });
      }
    }
  }

  if (lines.length === 0) {
    return { success: true, output: [], nextState: state, commandName: 'diff' };
  }

  return { success: true, output: lines, nextState: state, commandName: 'diff' };
}
