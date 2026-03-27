import type { GitState, ParsedCommand, CommandResult } from '../types';
import { errorResult, stdoutLines } from '../errors';
import { resolveRef, resolveHEAD, findMergeBase, getAncestors, currentBranch, getCommitTree } from '../GitRepository';
import { generateSHA, shortSHA } from '../hash';

export function merge(state: GitState, cmd: ParsedCommand): CommandResult {
  if (!state.initialised) return errorResult(state, 'not a git repository', 'merge');

  const targetRef = cmd.args[0];
  if (!targetRef) return errorResult(state, 'merge target required', 'merge');

  const targetSHA = resolveRef(state, targetRef);
  if (!targetSHA) return errorResult(state, `'${targetRef}' is not a valid ref`, 'merge');

  const headSHA = resolveHEAD(state);
  if (!headSHA) return errorResult(state, 'cannot merge into an empty branch', 'merge');

  if (targetSHA === headSHA) {
    return { success: true, output: stdoutLines('Already up to date.'), nextState: state, commandName: 'merge' };
  }

  // Fast-forward check: is HEAD an ancestor of target?
  const targetAncestors = getAncestors(state, targetSHA);
  const noFF = cmd.flags['no-ff'] === true;

  if (targetAncestors.has(headSHA) && !noFF) {
    // Fast-forward
    const branch = currentBranch(state);
    const newHeads = { ...state.refs.heads };
    if (branch) newHeads[branch] = targetSHA;

    return {
      success: true,
      output: stdoutLines(
        `Updating ${shortSHA(headSHA)}..${shortSHA(targetSHA)}`,
        'Fast-forward',
      ),
      nextState: {
        ...state,
        refs: { ...state.refs, heads: newHeads },
        HEAD: branch ? { kind: 'branch', name: branch } : { kind: 'detached', sha: targetSHA },
      },
      commandName: 'merge',
    };
  }

  // Check if target is already an ancestor of HEAD (nothing to do)
  const headAncestors = getAncestors(state, headSHA);
  if (headAncestors.has(targetSHA)) {
    return { success: true, output: stdoutLines('Already up to date.'), nextState: state, commandName: 'merge' };
  }

  // Three-way merge: create a merge commit
  findMergeBase(state, headSHA, targetSHA); // computed for future conflict detection

  // Merge the trees: combine entries from both sides
  const headEntries = getCommitTree(state, headSHA);
  const targetEntries = getCommitTree(state, targetSHA);

  const mergedEntries: Record<string, string> = {};
  for (const e of headEntries) mergedEntries[e.name] = e.blobSHA;
  for (const e of targetEntries) mergedEntries[e.name] = e.blobSHA; // target wins on conflict

  const treeContent = Object.entries(mergedEntries)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([n, s]) => `${n}:${s}`)
    .join('\n');
  const treeSHA = generateSHA('tree:' + treeContent);
  const tree = {
    sha: treeSHA,
    entries: Object.entries(mergedEntries)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([name, blobSHA]) => ({ name, blobSHA })),
  };

  const branch = currentBranch(state);
  const mergeMsg = cmd.flags['message']
    ? (cmd.flags['message'] as string)
    : `Merge branch '${targetRef}'`;

  const sha = generateSHA('merge:' + headSHA + ':' + targetSHA + ':' + mergeMsg + ':' + Date.now());
  const mergeCommit = {
    sha,
    parentSHAs: [headSHA, targetSHA],
    message: mergeMsg,
    author: state.config.user.name,
    timestamp: Date.now(),
    treeSHA,
  };

  const newHeads = { ...state.refs.heads };
  if (branch) newHeads[branch] = sha;

  return {
    success: true,
    output: stdoutLines(
      `Merge made by the 'ort' strategy.`,
      `[${branch ?? 'HEAD'} ${shortSHA(sha)}] ${mergeMsg}`,
    ),
    nextState: {
      ...state,
      commits: { ...state.commits, [sha]: mergeCommit },
      trees: { ...state.trees, [treeSHA]: tree },
      refs: { ...state.refs, heads: newHeads },
    },
    commandName: 'merge',
  };
}
