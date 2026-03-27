import type { GitState, ParsedCommand, CommandResult } from '../types';
import { errorResult, stdoutLines } from '../errors';

export function fetch(state: GitState, cmd: ParsedCommand): CommandResult {
  if (!state.initialised) return errorResult(state, 'not a git repository', 'fetch');

  const remoteName = cmd.args[0] ?? 'origin';
  const remote = state.remotes[remoteName];

  if (!remote) {
    return errorResult(state, `'${remoteName}' does not appear to be a git repository`, 'fetch');
  }

  // Sync remote tracking refs with the remote's current state
  const newRemoteTracking = {
    ...state.refs.remotes,
    [remoteName]: { ...remote.refs },
  };

  // Also bring in any commits from the remote that aren't in local state
  // (In the simulator the remote and local share the same commit pool, so nothing to do)

  const lines: string[] = [`From ${remote.url}`];
  for (const [branch, sha] of Object.entries(remote.refs)) {
    const existing = state.refs.remotes[remoteName]?.[branch];
    if (!existing) {
      lines.push(` * [new branch]      ${branch} -> ${remoteName}/${branch}`);
    } else if (existing !== sha) {
      lines.push(`   ${existing.slice(0, 7)}..${sha.slice(0, 7)}  ${branch} -> ${remoteName}/${branch}`);
    }
  }

  if (lines.length === 1) {
    return {
      success: true,
      output: stdoutLines('Already up to date.'),
      nextState: { ...state, refs: { ...state.refs, remotes: newRemoteTracking } },
      commandName: 'fetch',
    };
  }

  return {
    success: true,
    output: lines.map((text) => ({ kind: 'stdout' as const, text })),
    nextState: { ...state, refs: { ...state.refs, remotes: newRemoteTracking } },
    commandName: 'fetch',
  };
}
