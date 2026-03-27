import { describe, it, expect } from 'vitest';
import { rebase } from '../../commands/rebase';
import { buildState, makeCommit } from '../helpers';

const cmd = (args: string[]) => ({
  raw: 'git rebase',
  subcommand: 'rebase',
  args,
  flags: {},
});

describe('git rebase', () => {
  it('fails on uninitialised repo', () => {
    const state = buildState({ initialised: false });
    expect(rebase(state, cmd(['main'])).success).toBe(false);
  });

  it('fails with no target', () => {
    const c1 = makeCommit({ message: 'c1' });
    const state = buildState({ commits: [c1] });
    expect(rebase(state, cmd([])).success).toBe(false);
  });

  it('reports up to date when already on the target', () => {
    const c1 = makeCommit({ message: 'c1' });
    const state = buildState({ commits: [c1] });
    const result = rebase(state, cmd(['main']));
    expect(result.output[0].text).toContain('up to date');
  });

  it('fast-forwards when HEAD is an ancestor of target', () => {
    const c1 = makeCommit({ message: 'c1' });
    const c2 = makeCommit({ message: 'c2', parentSHAs: [c1.sha] });
    const state = buildState({ commits: [c1, c2], branches: { feature: c2.sha }, branch: 'main' });
    // main is at c1, feature is at c2 — rebasing main onto feature fast-forwards
    const result = rebase(state, cmd(['feature']));
    expect(result.success).toBe(true);
    expect(result.nextState.refs.heads['main']).toBe(c2.sha);
  });

  it('replays commits on top of target', () => {
    const root = makeCommit({ message: 'root' });
    const mainTip = makeCommit({ message: 'main-work', parentSHAs: [root.sha] });
    const featureTip = makeCommit({ message: 'feature-work', parentSHAs: [root.sha] });
    // HEAD on feature, rebase onto main
    const state = buildState({
      commits: [root, mainTip, featureTip],
      branch: 'feature',
      branches: { main: mainTip.sha, feature: featureTip.sha },
    });
    const result = rebase(state, cmd(['main']));
    expect(result.success).toBe(true);
    // The rebased feature commit should have mainTip as parent
    const newFeatureSHA = result.nextState.refs.heads['feature']!;
    const newCommit = result.nextState.commits[newFeatureSHA];
    expect(newCommit.parentSHAs[0]).toBe(mainTip.sha);
    // The message should be preserved
    expect(newCommit.message).toBe('feature-work');
  });

  it('produces new SHAs for replayed commits', () => {
    const root = makeCommit({ message: 'root' });
    const mainTip = makeCommit({ message: 'main-work', parentSHAs: [root.sha] });
    const featureTip = makeCommit({ message: 'feature-work', parentSHAs: [root.sha] });
    const state = buildState({
      commits: [root, mainTip, featureTip],
      branch: 'feature',
      branches: { main: mainTip.sha, feature: featureTip.sha },
    });
    const result = rebase(state, cmd(['main']));
    const newFeatureSHA = result.nextState.refs.heads['feature']!;
    // Rebased commit must have a different SHA than the original
    expect(newFeatureSHA).not.toBe(featureTip.sha);
  });

  it('fails on unrelated histories', () => {
    const a = makeCommit({ message: 'a' });
    const b = makeCommit({ message: 'b' });
    const state = buildState({ commits: [a], branches: { other: b.sha } });
    expect(rebase(state, cmd(['other'])).success).toBe(false);
  });
});
