import { describe, it, expect } from 'vitest';
import {
  createInitialState,
  resolveHEAD,
  currentBranch,
  resolveRef,
  getAncestors,
  findMergeBase,
  getLinearHistory,
  buildTreeFromStaging,
  advanceHEAD,
  applyCommitDiff,
} from '../GitRepository';
import { buildState, makeCommit, makeBlob } from './helpers';

describe('createInitialState', () => {
  it('returns an uninitialised state', () => {
    const s = createInitialState();
    expect(s.initialised).toBe(false);
    expect(s.commits).toEqual({});
    expect(s.HEAD).toEqual({ kind: 'branch', name: 'main' });
  });
});

describe('resolveHEAD', () => {
  it('returns null when no commits exist', () => {
    const s = buildState({ commits: [] });
    expect(resolveHEAD(s)).toBeNull();
  });

  it('returns the branch tip SHA on an attached HEAD', () => {
    const c1 = makeCommit({ message: 'init' });
    const s = buildState({ commits: [c1] });
    expect(resolveHEAD(s)).toBe(c1.sha);
  });

  it('returns the SHA directly on a detached HEAD', () => {
    const c1 = makeCommit({ message: 'init' });
    const s = buildState({ commits: [c1], detachedAt: c1.sha });
    expect(resolveHEAD(s)).toBe(c1.sha);
  });
});

describe('currentBranch', () => {
  it('returns branch name when HEAD is attached', () => {
    const s = buildState({});
    expect(currentBranch(s)).toBe('main');
  });

  it('returns null when HEAD is detached', () => {
    const c1 = makeCommit({ message: 'init' });
    const s = buildState({ commits: [c1], detachedAt: c1.sha });
    expect(currentBranch(s)).toBeNull();
  });
});

describe('resolveRef', () => {
  it('resolves HEAD to the current branch tip', () => {
    const c1 = makeCommit({ message: 'init' });
    const s = buildState({ commits: [c1] });
    expect(resolveRef(s, 'HEAD')).toBe(c1.sha);
  });

  it('resolves a local branch name', () => {
    const c1 = makeCommit({ message: 'init' });
    const s = buildState({ commits: [c1] });
    expect(resolveRef(s, 'main')).toBe(c1.sha);
  });

  it('resolves a full commit SHA', () => {
    const c1 = makeCommit({ message: 'init' });
    const s = buildState({ commits: [c1] });
    expect(resolveRef(s, c1.sha)).toBe(c1.sha);
  });

  it('resolves a 7-char abbreviated SHA', () => {
    const c1 = makeCommit({ message: 'init' });
    const s = buildState({ commits: [c1] });
    expect(resolveRef(s, c1.sha.slice(0, 7))).toBe(c1.sha);
  });

  it('resolves a remote tracking ref like origin/main', () => {
    const c1 = makeCommit({ message: 'init' });
    const s = buildState({
      commits: [c1],
      remoteRefs: { origin: { main: c1.sha } },
    });
    expect(resolveRef(s, 'origin/main')).toBe(c1.sha);
  });

  it('returns null for unknown ref', () => {
    const s = buildState({ commits: [] });
    expect(resolveRef(s, 'nonexistent')).toBeNull();
  });
});

describe('getAncestors', () => {
  it('returns just the commit itself for a root commit', () => {
    const c1 = makeCommit({ message: 'root' });
    const s = buildState({ commits: [c1] });
    expect(getAncestors(s, c1.sha)).toEqual(new Set([c1.sha]));
  });

  it('returns all ancestors in a linear chain', () => {
    const c1 = makeCommit({ message: 'c1' });
    const c2 = makeCommit({ message: 'c2', parentSHAs: [c1.sha] });
    const c3 = makeCommit({ message: 'c3', parentSHAs: [c2.sha] });
    const s = buildState({ commits: [c1, c2, c3] });
    const ancestors = getAncestors(s, c3.sha);
    expect(ancestors).toContain(c1.sha);
    expect(ancestors).toContain(c2.sha);
    expect(ancestors).toContain(c3.sha);
  });

  it('includes both parents of a merge commit', () => {
    const c1 = makeCommit({ message: 'root' });
    const c2 = makeCommit({ message: 'branch', parentSHAs: [c1.sha] });
    const merge = makeCommit({ message: 'merge', parentSHAs: [c1.sha, c2.sha] });
    const s = buildState({ commits: [c1, c2, merge] });
    const ancestors = getAncestors(s, merge.sha);
    expect(ancestors).toContain(c1.sha);
    expect(ancestors).toContain(c2.sha);
  });
});

describe('findMergeBase', () => {
  it('returns the common ancestor of two diverged branches', () => {
    const root = makeCommit({ message: 'root' });
    const a = makeCommit({ message: 'a', parentSHAs: [root.sha] });
    const b = makeCommit({ message: 'b', parentSHAs: [root.sha] });
    const s = buildState({ commits: [root, a, b] });
    expect(findMergeBase(s, a.sha, b.sha)).toBe(root.sha);
  });

  it('returns the tip itself when one is an ancestor of the other', () => {
    const c1 = makeCommit({ message: 'c1' });
    const c2 = makeCommit({ message: 'c2', parentSHAs: [c1.sha] });
    const s = buildState({ commits: [c1, c2] });
    expect(findMergeBase(s, c2.sha, c1.sha)).toBe(c1.sha);
  });

  it('returns null for completely unrelated commits', () => {
    const a = makeCommit({ message: 'a' });
    const b = makeCommit({ message: 'b' });
    const s = buildState({ commits: [a, b] });
    expect(findMergeBase(s, a.sha, b.sha)).toBeNull();
  });
});

describe('getLinearHistory', () => {
  it('returns commits oldest-first when reversed, newest first by default', () => {
    const c1 = makeCommit({ message: 'c1' });
    const c2 = makeCommit({ message: 'c2', parentSHAs: [c1.sha] });
    const c3 = makeCommit({ message: 'c3', parentSHAs: [c2.sha] });
    const s = buildState({ commits: [c1, c2, c3] });
    const history = getLinearHistory(s, c3.sha);
    expect(history.map((c) => c.message)).toEqual(['c3', 'c2', 'c1']);
  });

  it('follows first parent only for merge commits', () => {
    const c1 = makeCommit({ message: 'c1' });
    const side = makeCommit({ message: 'side', parentSHAs: [c1.sha] });
    const merge = makeCommit({ message: 'merge', parentSHAs: [c1.sha, side.sha] });
    const s = buildState({ commits: [c1, side, merge] });
    const history = getLinearHistory(s, merge.sha);
    // Follows first parent (c1), not side branch
    expect(history.map((c) => c.message)).toEqual(['merge', 'c1']);
  });
});

describe('buildTreeFromStaging', () => {
  it('builds a tree from staging entries', () => {
    const { sha: bSHA } = makeBlob('file.txt', 'hello');
    const s = buildState({ stagingEntries: { 'file.txt': bSHA } });
    const { sha, tree } = buildTreeFromStaging(s);
    expect(typeof sha).toBe('string');
    expect(tree.entries).toHaveLength(1);
    expect(tree.entries[0].name).toBe('file.txt');
  });

  it('sorts entries alphabetically', () => {
    const { sha: bSHA1 } = makeBlob('z.txt', 'z');
    const { sha: bSHA2 } = makeBlob('a.txt', 'a');
    const s = buildState({ stagingEntries: { 'z.txt': bSHA1, 'a.txt': bSHA2 } });
    const { tree } = buildTreeFromStaging(s);
    expect(tree.entries[0].name).toBe('a.txt');
    expect(tree.entries[1].name).toBe('z.txt');
  });

  it('is deterministic — same staging produces same SHA', () => {
    const { sha: bSHA } = makeBlob('f.txt', 'x');
    const s = buildState({ stagingEntries: { 'f.txt': bSHA } });
    expect(buildTreeFromStaging(s).sha).toBe(buildTreeFromStaging(s).sha);
  });
});

describe('advanceHEAD', () => {
  it('advances the current branch ref to the new SHA', () => {
    const c1 = makeCommit({ message: 'c1' });
    const c2 = makeCommit({ message: 'c2', parentSHAs: [c1.sha] });
    const s = buildState({ commits: [c1] });
    const newRefs = advanceHEAD(s, c2.sha);
    expect(newRefs.heads['main']).toBe(c2.sha);
  });

  it('does not change other branch refs', () => {
    const c1 = makeCommit({ message: 'c1' });
    const c2 = makeCommit({ message: 'c2', parentSHAs: [c1.sha] });
    const s = buildState({ commits: [c1], branches: { feature: c1.sha } });
    const newRefs = advanceHEAD(s, c2.sha);
    expect(newRefs.heads['feature']).toBe(c1.sha);
  });
});

describe('applyCommitDiff', () => {
  it('stages additions from the commit', () => {
    const c1 = makeCommit({ message: 'add file', files: { 'new.txt': 'hello' } });
    const s = buildState({ commits: [c1] });
    const { stagingArea } = applyCommitDiff(s, c1.sha);
    expect(stagingArea.entries['new.txt']).toBeDefined();
  });

  it('removes deleted files from staging', () => {
    const c1 = makeCommit({ message: 'init', files: { 'old.txt': 'content' } });
    const c2 = makeCommit({ message: 'delete', files: {}, parentSHAs: [c1.sha] });
    const s = buildState({ commits: [c1, c2], stagingEntries: { 'old.txt': 'some-sha' } });
    const { stagingArea } = applyCommitDiff(s, c2.sha);
    expect(stagingArea.entries['old.txt']).toBeUndefined();
  });
});
