import { describe, it, expect } from 'vitest';
import { merge } from '../../commands/merge';
import { buildState, makeCommit } from '../helpers';

const cmd = (args: string[], flags: Record<string, string | boolean> = {}) => ({
  raw: 'git merge',
  subcommand: 'merge',
  args,
  flags,
});

describe('git merge', () => {
  it('fails on uninitialised repo', () => {
    const state = buildState({ initialised: false });
    expect(merge(state, cmd(['feature'])).success).toBe(false);
  });

  it('fails with no target', () => {
    const c1 = makeCommit({ message: 'init' });
    const state = buildState({ commits: [c1] });
    expect(merge(state, cmd([])).success).toBe(false);
  });

  it('fails when target ref does not exist', () => {
    const c1 = makeCommit({ message: 'init' });
    const state = buildState({ commits: [c1] });
    expect(merge(state, cmd(['nonexistent'])).success).toBe(false);
  });

  it('reports "Already up to date" when merging same SHA', () => {
    const c1 = makeCommit({ message: 'init' });
    const state = buildState({ commits: [c1] });
    const result = merge(state, cmd(['main']));
    expect(result.output[0].text).toBe('Already up to date.');
  });

  it('fast-forwards when target is a descendant', () => {
    const c1 = makeCommit({ message: 'c1' });
    const c2 = makeCommit({ message: 'c2', parentSHAs: [c1.sha] });
    // main at c1, feature at c2 — feature is ahead, so FF is possible
    const state = buildState({ commits: [c1, c2], branches: { main: c1.sha, feature: c2.sha } });
    const result = merge(state, cmd(['feature']));
    expect(result.success).toBe(true);
    expect(result.output.some((l) => l.text.includes('Fast-forward'))).toBe(true);
    expect(result.nextState.refs.heads['main']).toBe(c2.sha);
  });

  it('creates a merge commit on diverged branches', () => {
    const root = makeCommit({ message: 'root' });
    const a = makeCommit({ message: 'a', parentSHAs: [root.sha] });
    const b = makeCommit({ message: 'b', parentSHAs: [root.sha] });
    const state = buildState({ commits: [root, a], branches: { feature: b.sha } });
    const result = merge(state, cmd(['feature']));
    expect(result.success).toBe(true);
    const newSHA = result.nextState.refs.heads['main']!;
    expect(result.nextState.commits[newSHA].parentSHAs).toHaveLength(2);
  });

  it('forces merge commit with --no-ff', () => {
    const c1 = makeCommit({ message: 'c1' });
    const c2 = makeCommit({ message: 'c2', parentSHAs: [c1.sha] });
    const state = buildState({ commits: [c1, c2], branches: { main: c1.sha, feature: c2.sha } });
    const result = merge(state, cmd(['feature'], { 'no-ff': true }));
    expect(result.success).toBe(true);
    const newSHA = result.nextState.refs.heads['main']!;
    // With --no-ff, a merge commit is created even when FF is possible
    expect(result.nextState.commits[newSHA].parentSHAs).toHaveLength(2);
  });
});
