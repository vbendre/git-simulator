import type { GitState, ParsedCommand, CommandResult } from '../types';
import { errorResult, stdoutLines } from '../errors';
import { generateSHA, shortSHA } from '../hash';
import { resolveHEAD, buildTreeFromStaging, advanceHEAD, currentBranch } from '../GitRepository';

export function commit(state: GitState, cmd: ParsedCommand): CommandResult {
  if (!state.initialised) return errorResult(state, 'not a git repository', 'commit');

  const message = cmd.flags['message'] as string | undefined;
  if (!message) return errorResult(state, "aborting commit due to empty commit message. Use -m 'message'", 'commit');

  const hasStaged = Object.keys(state.stagingArea.entries).length > 0;
  const allowEmpty = cmd.flags['allow-empty'] === true;

  if (!hasStaged && !allowEmpty) {
    return errorResult(state, 'nothing to commit, working tree clean', 'commit');
  }

  const { sha: treeSHA, tree } = buildTreeFromStaging(state);
  const parentSHA = resolveHEAD(state);
  const sha = generateSHA(
    'commit:' + treeSHA + ':' + message + ':' + (parentSHA ?? '') + ':' + Date.now(),
  );

  const newCommit = {
    sha,
    parentSHAs: parentSHA ? [parentSHA] : [],
    message,
    author: state.config.user.name,
    timestamp: Date.now(),
    treeSHA,
  };

  const branch = currentBranch(state) ?? 'HEAD';
  const nextState: GitState = {
    ...state,
    commits: { ...state.commits, [sha]: newCommit },
    blobs: { ...state.blobs },
    trees: { ...state.trees, [treeSHA]: tree },
    refs: advanceHEAD(state, sha),
    stagingArea: { entries: {} },
  };

  const output = stdoutLines(`[${branch} ${shortSHA(sha)}] ${message}`);

  return { success: true, output, nextState, commandName: 'commit' };
}
