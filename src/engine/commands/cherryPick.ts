import type { GitState, ParsedCommand, CommandResult } from '../types';
import { errorResult, stdoutLines } from '../errors';
import { resolveRef, resolveHEAD, currentBranch, applyCommitDiff, buildTreeFromStaging } from '../GitRepository';
import { generateSHA, shortSHA } from '../hash';

export function cherryPick(state: GitState, cmd: ParsedCommand): CommandResult {
  if (!state.initialised) return errorResult(state, 'not a git repository', 'cherry-pick');

  const targetRef = cmd.args[0];
  if (!targetRef) return errorResult(state, 'cherry-pick target required', 'cherry-pick');

  const targetSHA = resolveRef(state, targetRef);
  if (!targetSHA) return errorResult(state, `'${targetRef}' is not a valid ref`, 'cherry-pick');

  const headSHA = resolveHEAD(state);
  if (!headSHA) return errorResult(state, 'cannot cherry-pick onto empty branch', 'cherry-pick');

  const targetCommit = state.commits[targetSHA];
  if (!targetCommit) return errorResult(state, `commit '${targetSHA}' not found`, 'cherry-pick');

  // Apply the diff from the target commit onto the current staging area
  const { stagingArea: newStagingArea, blobs: newBlobs } = applyCommitDiff(state, targetSHA);

  // Build new tree
  const stagingState = { ...state, stagingArea: newStagingArea, blobs: newBlobs };
  const { sha: treeSHA, tree } = buildTreeFromStaging(stagingState);

  const branch = currentBranch(state);
  const message = cmd.flags['message']
    ? (cmd.flags['message'] as string)
    : targetCommit.message;

  const newSHA = generateSHA('cherry-pick:' + headSHA + ':' + targetSHA + ':' + message);
  const newCommit = {
    sha: newSHA,
    parentSHAs: [headSHA],
    message,
    author: targetCommit.author,
    timestamp: Date.now(),
    treeSHA,
  };

  const newHeads = { ...state.refs.heads };
  if (branch) newHeads[branch] = newSHA;

  return {
    success: true,
    output: stdoutLines(`[${branch ?? 'HEAD'} ${shortSHA(newSHA)}] ${message}`),
    nextState: {
      ...state,
      commits: { ...state.commits, [newSHA]: newCommit },
      blobs: newBlobs,
      trees: { ...state.trees, [treeSHA]: tree },
      refs: { ...state.refs, heads: newHeads },
      stagingArea: { entries: {} },
    },
    commandName: 'cherry-pick',
  };
}
