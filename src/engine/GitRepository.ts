import type { GitState, SHA, RefName, Commit, Tree, TreeEntry } from './types';
import { generateSHA } from './hash';

export function createInitialState(): GitState {
  return {
    initialised: false,
    commits: {},
    blobs: {},
    trees: {},
    refs: {
      heads: {},
      remotes: {},
      tags: {},
    },
    HEAD: { kind: 'branch', name: 'main' },
    stagingArea: { entries: {} },
    workingTree: {},
    remotes: {},
    config: { user: { name: 'User', email: 'user@example.com' } },
  };
}

// Resolve HEAD to a SHA (null if no commits yet)
export function resolveHEAD(state: GitState): SHA | null {
  const head = state.HEAD;
  if (head.kind === 'detached') return head.sha;
  return state.refs.heads[head.name] ?? null;
}

// Get the name of the current branch (null if detached)
export function currentBranch(state: GitState): RefName | null {
  if (state.HEAD.kind === 'branch') return state.HEAD.name;
  return null;
}

// Resolve a ref (branch name, remote tracking ref, tag, or SHA) to a commit SHA
export function resolveRef(state: GitState, ref: string): SHA | null {
  // HEAD special case
  if (ref === 'HEAD') return resolveHEAD(state);

  // Local branch
  if (state.refs.heads[ref] !== undefined) return state.refs.heads[ref];

  // Remote tracking: "origin/main"
  const slashIdx = ref.indexOf('/');
  if (slashIdx !== -1) {
    const remoteName = ref.slice(0, slashIdx);
    const branchName = ref.slice(slashIdx + 1);
    const remoteRefs = state.refs.remotes[remoteName];
    if (remoteRefs?.[branchName]) return remoteRefs[branchName];
  }

  // Tag
  if (state.refs.tags[ref] !== undefined) return state.refs.tags[ref];

  // Direct SHA (full or abbreviated 7-char)
  if (state.commits[ref]) return ref;
  const match = Object.keys(state.commits).find((sha) => sha.startsWith(ref));
  if (match) return match;

  return null;
}

// Get all commits reachable from a SHA (inclusive)
export function getAncestors(state: GitState, sha: SHA): Set<SHA> {
  const visited = new Set<SHA>();
  const queue: SHA[] = [sha];
  while (queue.length > 0) {
    const cur = queue.shift()!;
    if (visited.has(cur)) continue;
    visited.add(cur);
    const commit = state.commits[cur];
    if (commit) {
      for (const p of commit.parentSHAs) queue.push(p);
    }
  }
  return visited;
}

// Find the best common ancestor (merge base) of two commits
export function findMergeBase(state: GitState, sha1: SHA, sha2: SHA): SHA | null {
  const ancestors1 = getAncestors(state, sha1);
  // Walk sha2's ancestors, first one found in ancestors1 is the merge base
  const queue: SHA[] = [sha2];
  const visited = new Set<SHA>();
  while (queue.length > 0) {
    const cur = queue.shift()!;
    if (visited.has(cur)) continue;
    visited.add(cur);
    if (ancestors1.has(cur)) return cur;
    const commit = state.commits[cur];
    if (commit) {
      for (const p of commit.parentSHAs) queue.push(p);
    }
  }
  return null;
}

// Get the commit history from a SHA back to root (linear, follows first parent)
export function getLinearHistory(state: GitState, sha: SHA): Commit[] {
  const result: Commit[] = [];
  let cur: SHA | null = sha;
  while (cur) {
    const c: Commit | undefined = state.commits[cur];
    if (!c) break;
    result.push(c);
    cur = c.parentSHAs[0] ?? null;
  }
  return result;
}

// Build a Tree object from staging area entries and return its SHA
export function buildTreeFromStaging(state: GitState): { sha: SHA; tree: Tree } {
  const entries: TreeEntry[] = Object.entries(state.stagingArea.entries).map(
    ([name, blobSHA]) => ({ name, blobSHA }),
  );
  entries.sort((a, b) => a.name.localeCompare(b.name));
  const treeContent = entries.map((e) => `${e.name}:${e.blobSHA}`).join('\n');
  const sha = generateSHA('tree:' + treeContent);
  return { sha, tree: { sha, entries } };
}

// Get the tree entries for a commit (empty if no tree)
export function getCommitTree(state: GitState, commitSHA: SHA): TreeEntry[] {
  const commit = state.commits[commitSHA];
  if (!commit) return [];
  const tree = state.trees[commit.treeSHA];
  return tree?.entries ?? [];
}

// Advance HEAD (and the current branch ref) to a new commit SHA
export function advanceHEAD(state: GitState, newSHA: SHA): GitState['refs'] {
  const refs = {
    heads: { ...state.refs.heads },
    remotes: { ...state.refs.remotes },
    tags: { ...state.refs.tags },
  };
  if (state.HEAD.kind === 'branch') {
    refs.heads[state.HEAD.name] = newSHA;
  }
  return refs;
}

// Apply a commit's diff (vs its first parent) onto the current staging area
export function applyCommitDiff(
  state: GitState,
  commitSHA: SHA,
): { stagingArea: GitState['stagingArea']; blobs: GitState['blobs'] } {
  const commit = state.commits[commitSHA];
  if (!commit) return { stagingArea: state.stagingArea, blobs: state.blobs };

  const parentEntries =
    commit.parentSHAs.length > 0 ? getCommitTree(state, commit.parentSHAs[0]) : [];
  const commitEntries = getCommitTree(state, commitSHA);

  const parentMap = Object.fromEntries(parentEntries.map((e) => [e.name, e.blobSHA]));
  const commitMap = Object.fromEntries(commitEntries.map((e) => [e.name, e.blobSHA]));

  const newEntries = { ...state.stagingArea.entries };
  const newBlobs = { ...state.blobs };

  // Apply additions/modifications
  for (const [name, blobSHA] of Object.entries(commitMap)) {
    if (parentMap[name] !== blobSHA) {
      newEntries[name] = blobSHA;
      if (state.blobs[blobSHA]) {
        newBlobs[blobSHA] = state.blobs[blobSHA];
      }
    }
  }
  // Apply deletions
  for (const name of Object.keys(parentMap)) {
    if (!(name in commitMap)) {
      delete newEntries[name];
    }
  }

  return { stagingArea: { entries: newEntries }, blobs: newBlobs };
}
