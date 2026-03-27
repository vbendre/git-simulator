import type { GitState, ParsedCommand, CommandResult } from '../types';
import { errorResult, stdoutLines } from '../errors';
import { resolveRef, resolveHEAD } from '../GitRepository';

export function checkout(state: GitState, cmd: ParsedCommand): CommandResult {
  if (!state.initialised) return errorResult(state, 'not a git repository', 'checkout');

  const createBranch = cmd.flags['branch'] === true || typeof cmd.flags['branch'] === 'string';
  const target = typeof cmd.flags['branch'] === 'string'
    ? cmd.flags['branch'] as string
    : cmd.args[0];

  if (!target) return errorResult(state, 'you must specify what to check out', 'checkout');

  if (createBranch) {
    // git checkout -b <new-branch>
    if (state.refs.heads[target]) {
      return errorResult(state, `a branch named '${target}' already exists`, 'checkout');
    }
    const startSHA = resolveHEAD(state);
    if (!startSHA) return errorResult(state, 'cannot create branch from empty HEAD', 'checkout');

    return {
      success: true,
      output: stdoutLines(`Switched to a new branch '${target}'`),
      nextState: {
        ...state,
        refs: { ...state.refs, heads: { ...state.refs.heads, [target]: startSHA } },
        HEAD: { kind: 'branch', name: target },
      },
      commandName: 'checkout',
    };
  }

  // Checkout an existing branch
  if (state.refs.heads[target] !== undefined) {
    return {
      success: true,
      output: stdoutLines(`Switched to branch '${target}'`),
      nextState: { ...state, HEAD: { kind: 'branch', name: target } },
      commandName: 'checkout',
    };
  }

  // Checkout a commit (detached HEAD)
  const sha = resolveRef(state, target);
  if (sha) {
    return {
      success: true,
      output: stdoutLines(
        `HEAD is now at ${sha.slice(0, 7)} ${state.commits[sha]?.message ?? ''}`,
        `You are in 'detached HEAD' state.`,
      ),
      nextState: { ...state, HEAD: { kind: 'detached', sha } },
      commandName: 'checkout',
    };
  }

  return errorResult(state, `pathspec '${target}' did not match any file(s) known to git`, 'checkout');
}
