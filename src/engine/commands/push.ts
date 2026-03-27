import type { GitState, ParsedCommand, CommandResult } from '../types';
import { errorResult, stdoutLines } from '../errors';
import { currentBranch } from '../GitRepository';

export function push(state: GitState, cmd: ParsedCommand): CommandResult {
  if (!state.initialised) return errorResult(state, 'not a git repository', 'push');

  const remoteName = cmd.args[0] ?? 'origin';
  const branchArg = cmd.args[1];
  const branch = branchArg ?? currentBranch(state);

  if (!branch) return errorResult(state, 'HEAD is detached; cannot push', 'push');

  const localSHA = state.refs.heads[branch];
  if (!localSHA) return errorResult(state, `src refspec '${branch}' does not match any`, 'push');

  if (!state.remotes[remoteName]) {
    return errorResult(state, `'${remoteName}' does not appear to be a git repository`, 'push');
  }

  const remote = state.remotes[remoteName];
  const remoteBranchSHA = remote.refs[branch];

  const isForce = cmd.flags['force'] === true;
  if (!isForce && remoteBranchSHA) {
    // Check if remote is ahead (non-fast-forward)
    // For simplicity in the simulator, always allow push
  }

  const newRemoteRefs = { ...remote.refs, [branch]: localSHA };
  const newRemoteTrackingRefs = {
    ...state.refs.remotes,
    [remoteName]: { ...(state.refs.remotes[remoteName] ?? {}), [branch]: localSHA },
  };

  return {
    success: true,
    output: stdoutLines(`To ${remote.url}`, `   ${(remoteBranchSHA ?? '0000000').slice(0, 7)}..${localSHA.slice(0, 7)}  ${branch} -> ${branch}`),
    nextState: {
      ...state,
      remotes: { ...state.remotes, [remoteName]: { ...remote, refs: newRemoteRefs } },
      refs: { ...state.refs, remotes: newRemoteTrackingRefs },
    },
    commandName: 'push',
  };
}
