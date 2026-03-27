import type { GitState, ParsedCommand, CommandResult } from '../types';
import { errorResult } from '../errors';

export function remote(state: GitState, cmd: ParsedCommand): CommandResult {
  if (!state.initialised) return errorResult(state, 'not a git repository', 'remote');

  const subcommand = cmd.args[0];

  if (!subcommand || subcommand === 'show' || subcommand === '-v') {
    const lines = Object.entries(state.remotes).flatMap(([name, r]) => [
      `${name}\t${r.url} (fetch)`,
      `${name}\t${r.url} (push)`,
    ]);
    return {
      success: true,
      output: lines.map((text) => ({ kind: 'stdout' as const, text })),
      nextState: state,
      commandName: 'remote',
    };
  }

  if (subcommand === 'add') {
    const name = cmd.args[1];
    const url = cmd.args[2];
    if (!name || !url) return errorResult(state, 'usage: git remote add <name> <url>', 'remote');
    if (state.remotes[name]) return errorResult(state, `remote ${name} already exists`, 'remote');

    return {
      success: true,
      output: [],
      nextState: {
        ...state,
        remotes: { ...state.remotes, [name]: { name, url, refs: {} } },
      },
      commandName: 'remote',
    };
  }

  if (subcommand === 'remove' || subcommand === 'rm') {
    const name = cmd.args[1];
    if (!name) return errorResult(state, 'usage: git remote remove <name>', 'remote');
    if (!state.remotes[name]) return errorResult(state, `No such remote: '${name}'`, 'remote');

    const newRemotes = { ...state.remotes };
    delete newRemotes[name];
    const newRemoteRefs = { ...state.refs.remotes };
    delete newRemoteRefs[name];

    return {
      success: true,
      output: [],
      nextState: { ...state, remotes: newRemotes, refs: { ...state.refs, remotes: newRemoteRefs } },
      commandName: 'remote',
    };
  }

  return errorResult(state, `unknown subcommand: '${subcommand}'`, 'remote');
}
