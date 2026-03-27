import type { GitState, ParsedCommand, CommandResult } from '../types';
import { errorResult } from '../errors';
import { fetch } from './fetch';
import { merge } from './merge';
import { currentBranch } from '../GitRepository';

export function pull(state: GitState, cmd: ParsedCommand): CommandResult {
  if (!state.initialised) return errorResult(state, 'not a git repository', 'pull');

  const remoteName = cmd.args[0] ?? 'origin';
  const branch = currentBranch(state);
  if (!branch) return errorResult(state, 'HEAD is detached; cannot pull', 'pull');

  // Step 1: fetch
  const fetchResult = fetch(state, { ...cmd, subcommand: 'fetch', args: [remoteName] });
  if (!fetchResult.success) return { ...fetchResult, commandName: 'pull' };

  // Step 2: merge the remote tracking branch
  const mergeCmd = {
    ...cmd,
    subcommand: 'merge',
    args: [`${remoteName}/${branch}`],
    flags: {},
  };
  const mergeResult = merge(fetchResult.nextState, mergeCmd);

  return {
    ...mergeResult,
    output: [...fetchResult.output, ...mergeResult.output],
    commandName: 'pull',
  };
}
