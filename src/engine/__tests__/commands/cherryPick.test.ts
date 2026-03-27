import { describe, it, expect } from 'vitest';
import { cherryPick } from '../../commands/cherryPick';
import { buildState, makeCommit } from '../helpers';

const cmd = (args: string[]) => ({
  raw: 'git cherry-pick',
  subcommand: 'cherry-pick',
  args,
  flags: {},
});

describe('git cherry-pick', () => {
  it('fails on uninitialised repo', () => {
    const state = buildState({ initialised: false });
    expect(cherryPick(state, cmd(['abc1234'])).success).toBe(false);
  });

  it('fails with no target', () => {
    const c1 = makeCommit({ message: 'c1' });
    const state = buildState({ commits: [c1] });
    expect(cherryPick(state, cmd([])).success).toBe(false);
  });

  it('fails when target commit does not exist', () => {
    const c1 = makeCommit({ message: 'c1' });
    const state = buildState({ commits: [c1] });
    expect(cherryPick(state, cmd(['deadbeef'])).success).toBe(false);
  });

  it('creates a new commit with the same message', () => {
    const root = makeCommit({ message: 'root' });
    const sideCommit = makeCommit({ message: 'add feature', files: { 'feat.ts': 'x' }, parentSHAs: [root.sha] });
    // main is at root, cherry-pick sideCommit onto main
    const state = buildState({
      commits: [root, sideCommit],
      branch: 'main',
      branches: { main: root.sha, side: sideCommit.sha },
    });
    const result = cherryPick(state, cmd([sideCommit.sha]));
    expect(result.success).toBe(true);
    const newSHA = result.nextState.refs.heads['main']!;
    expect(result.nextState.commits[newSHA].message).toBe('add feature');
  });

  it('produces a new SHA (not a duplicate of the original)', () => {
    const root = makeCommit({ message: 'root' });
    const sideCommit = makeCommit({ message: 'feat', parentSHAs: [root.sha] });
    const state = buildState({
      commits: [root, sideCommit],
      branch: 'main',
      branches: { main: root.sha, side: sideCommit.sha },
    });
    const result = cherryPick(state, cmd([sideCommit.sha]));
    const newSHA = result.nextState.refs.heads['main']!;
    expect(newSHA).not.toBe(sideCommit.sha);
  });

  it('sets HEAD commit as parent of the cherry-picked commit', () => {
    const root = makeCommit({ message: 'root' });
    const extra = makeCommit({ message: 'main-extra', parentSHAs: [root.sha] });
    const sideCommit = makeCommit({ message: 'side', parentSHAs: [root.sha] });
    const state = buildState({
      commits: [root, extra, sideCommit],
      branch: 'main',
      branches: { main: extra.sha, side: sideCommit.sha },
    });
    const result = cherryPick(state, cmd([sideCommit.sha]));
    const newSHA = result.nextState.refs.heads['main']!;
    expect(result.nextState.commits[newSHA].parentSHAs[0]).toBe(extra.sha);
  });

  it('clears staging area after cherry-pick', () => {
    const root = makeCommit({ message: 'root' });
    const sideCommit = makeCommit({ message: 'side', parentSHAs: [root.sha] });
    const state = buildState({
      commits: [root, sideCommit],
      branch: 'main',
      branches: { main: root.sha },
    });
    const result = cherryPick(state, cmd([sideCommit.sha]));
    expect(result.nextState.stagingArea.entries).toEqual({});
  });
});
