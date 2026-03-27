import type { GitState, ParsedCommand, CommandResult } from '../types';
import { errorResult, stdoutLines } from '../errors';
import { resolveRef, resolveHEAD } from '../GitRepository';

export function branch(state: GitState, cmd: ParsedCommand): CommandResult {
  if (!state.initialised) return errorResult(state, 'not a git repository', 'branch');

  const isDelete = cmd.flags['delete'] === true || cmd.flags['forceDelete'] === true;
  const isForce = cmd.flags['forceDelete'] === true;
  const listAll = cmd.flags['all'] === true;

  // List branches
  if (cmd.args.length === 0 && !isDelete) {
    const branches = Object.keys(state.refs.heads)
      .map((name) => {
        const isCurrent =
          state.HEAD.kind === 'branch' && state.HEAD.name === name;
        const prefix = isCurrent ? '* ' : '  ';
        return `${prefix}${name}`;
      });

    let remoteLines: string[] = [];
    if (listAll) {
      for (const [remote, refs] of Object.entries(state.refs.remotes)) {
        for (const name of Object.keys(refs)) {
          remoteLines.push(`  remotes/${remote}/${name}`);
        }
      }
    }

    const lines = [...branches, ...remoteLines];
    return {
      success: true,
      output: lines.length > 0 ? lines.map((t) => ({ kind: 'stdout' as const, text: t })) : [],
      nextState: state,
      commandName: 'branch',
    };
  }

  const branchName = cmd.args[0];
  if (!branchName) return errorResult(state, 'branch name required', 'branch');

  // Delete branch
  if (isDelete) {
    if (!state.refs.heads[branchName]) {
      return errorResult(state, `branch '${branchName}' not found`, 'branch');
    }
    if (state.HEAD.kind === 'branch' && state.HEAD.name === branchName) {
      return errorResult(state, `cannot delete the branch '${branchName}' that you are currently on`, 'branch');
    }
    if (!isForce) {
      // Simulate merge check — allow for simplicity
    }
    const newHeads = { ...state.refs.heads };
    const deletedSHA = newHeads[branchName];
    delete newHeads[branchName];
    return {
      success: true,
      output: stdoutLines(`Deleted branch ${branchName} (was ${deletedSHA.slice(0, 7)}).`),
      nextState: { ...state, refs: { ...state.refs, heads: newHeads } },
      commandName: 'branch',
    };
  }

  // Create branch
  if (state.refs.heads[branchName] && !cmd.flags['force']) {
    return errorResult(state, `a branch named '${branchName}' already exists`, 'branch');
  }

  // Start point
  let startSHA =
    cmd.args[1] ? resolveRef(state, cmd.args[1]) : resolveHEAD(state);

  if (!startSHA) {
    return errorResult(state, 'not a valid object name: HEAD (no commits yet?)', 'branch');
  }

  return {
    success: true,
    output: [],
    nextState: {
      ...state,
      refs: {
        ...state.refs,
        heads: { ...state.refs.heads, [branchName]: startSHA },
      },
    },
    commandName: 'branch',
  };
}
