import type { GitState, ParsedCommand, CommandResult, SHA } from '../types';
import { errorResult, stdoutLines } from '../errors';
import { resolveRef, resolveHEAD, findMergeBase, getLinearHistory, currentBranch, getCommitTree } from '../GitRepository';
import { generateSHA, shortSHA } from '../hash';

export function rebase(state: GitState, cmd: ParsedCommand): CommandResult {
  if (!state.initialised) return errorResult(state, 'not a git repository', 'rebase');

  const targetRef = cmd.args[0];
  if (!targetRef) return errorResult(state, 'rebase target required', 'rebase');

  const targetSHA = resolveRef(state, targetRef);
  if (!targetSHA) return errorResult(state, `'${targetRef}' is not a valid ref`, 'rebase');

  const headSHA = resolveHEAD(state);
  if (!headSHA) return errorResult(state, 'cannot rebase: no commits on current branch', 'rebase');

  if (targetSHA === headSHA) {
    return { success: true, output: stdoutLines('Current branch is up to date.'), nextState: state, commandName: 'rebase' };
  }

  const mergeBase = findMergeBase(state, headSHA, targetSHA);
  if (!mergeBase) {
    return errorResult(state, 'fatal: refusing to rebase onto unrelated history', 'rebase');
  }

  if (mergeBase === headSHA) {
    // Fast-forward
    const branch = currentBranch(state);
    const newHeads = { ...state.refs.heads };
    if (branch) newHeads[branch] = targetSHA;
    return {
      success: true,
      output: stdoutLines('Fast-forwarded HEAD to ' + shortSHA(targetSHA)),
      nextState: { ...state, refs: { ...state.refs, heads: newHeads } },
      commandName: 'rebase',
    };
  }

  // Collect commits to replay: from mergeBase+1 to headSHA
  const headHistory = getLinearHistory(state, headSHA);
  const commitsToReplay: typeof headHistory = [];
  for (const c of headHistory) {
    if (c.sha === mergeBase) break;
    commitsToReplay.push(c);
  }
  commitsToReplay.reverse(); // oldest first

  // Replay each commit on top of targetSHA
  let newState = state;
  let currentParent = targetSHA;
  const newSHAs: SHA[] = [];

  for (const original of commitsToReplay) {
    // Get the diff of this commit vs its parent and apply onto current parent
    const originalEntries = getCommitTree(newState, original.sha);
    const parentEntries =
      original.parentSHAs.length > 0 ? getCommitTree(newState, original.parentSHAs[0]) : [];

    // Start from current parent's tree
    const currentParentEntries = getCommitTree(newState, currentParent);
    const newTreeMap: Record<string, string> = Object.fromEntries(
      currentParentEntries.map((e) => [e.name, e.blobSHA]),
    );

    const parentMap = Object.fromEntries(parentEntries.map((e) => [e.name, e.blobSHA]));
    const originalMap = Object.fromEntries(originalEntries.map((e) => [e.name, e.blobSHA]));

    // Apply diff
    for (const [name, blobSHA] of Object.entries(originalMap)) {
      if (parentMap[name] !== blobSHA) newTreeMap[name] = blobSHA;
    }
    for (const name of Object.keys(parentMap)) {
      if (!(name in originalMap)) delete newTreeMap[name];
    }

    const treeContent = Object.entries(newTreeMap)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([n, s]) => `${n}:${s}`)
      .join('\n');
    const treeSHA = generateSHA('tree:' + treeContent);
    const tree = {
      sha: treeSHA,
      entries: Object.entries(newTreeMap)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([name, blobSHA]) => ({ name, blobSHA })),
    };

    const newSHA = generateSHA('rebase:' + currentParent + ':' + original.message + ':' + treeSHA);
    const newCommit = {
      sha: newSHA,
      parentSHAs: [currentParent],
      message: original.message,
      author: original.author,
      timestamp: original.timestamp + 1,
      treeSHA,
    };

    newState = {
      ...newState,
      commits: { ...newState.commits, [newSHA]: newCommit },
      trees: { ...newState.trees, [treeSHA]: tree },
    };

    currentParent = newSHA;
    newSHAs.push(newSHA);
  }

  // Update branch ref
  const branch = currentBranch(state);
  const newHeads = { ...newState.refs.heads };
  if (branch) newHeads[branch] = currentParent;

  return {
    success: true,
    output: stdoutLines(
      `Successfully rebased and updated refs/heads/${branch ?? 'HEAD'}.`,
    ),
    nextState: { ...newState, refs: { ...newState.refs, heads: newHeads } },
    commandName: 'rebase',
  };
}
