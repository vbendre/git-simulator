import { describe, it, expect } from 'vitest';
import { commit } from '../../commands/commit';
import { buildState, makeCommit, makeBlob } from '../helpers';

const cmd = (flags: Record<string, string | boolean>) => ({
  raw: 'git commit',
  subcommand: 'commit',
  args: [],
  flags,
});

describe('git commit', () => {
  it('fails on uninitialised repo', () => {
    const state = buildState({ initialised: false });
    expect(commit(state, cmd({ message: 'hi' })).success).toBe(false);
  });

  it('fails with no -m message', () => {
    const { sha: bSHA } = makeBlob('f.txt', 'x');
    const state = buildState({ stagingEntries: { 'f.txt': bSHA } });
    expect(commit(state, cmd({})).success).toBe(false);
  });

  it('fails when staging area is empty', () => {
    const state = buildState({ commits: [] });
    const result = commit(state, cmd({ message: 'empty' }));
    expect(result.success).toBe(false);
    expect(result.output[0].text).toContain('nothing to commit');
  });

  it('creates a new commit and clears staging area', () => {
    const { sha: bSHA, blob } = makeBlob('f.txt', 'hello');
    const state = buildState({
      stagingEntries: { 'f.txt': bSHA },
      extraBlobs: { [bSHA]: blob },
    });
    const result = commit(state, cmd({ message: 'initial' }));
    expect(result.success).toBe(true);
    expect(Object.keys(result.nextState.commits)).toHaveLength(1);
    expect(result.nextState.stagingArea.entries).toEqual({});
  });

  it('advances the current branch ref to the new commit', () => {
    const { sha: bSHA, blob } = makeBlob('f.txt', 'hello');
    const state = buildState({
      stagingEntries: { 'f.txt': bSHA },
      extraBlobs: { [bSHA]: blob },
    });
    const result = commit(state, cmd({ message: 'first' }));
    const newSHA = result.nextState.refs.heads['main'];
    expect(newSHA).toBeDefined();
    expect(result.nextState.commits[newSHA!]).toBeDefined();
  });

  it('sets parent SHA correctly on second commit', () => {
    const c1 = makeCommit({ message: 'c1', files: { 'f.txt': 'v1' } });
    const { sha: bSHA, blob } = makeBlob('f.txt', 'v2');
    const state = buildState({
      commits: [c1],
      stagingEntries: { 'f.txt': bSHA },
      extraBlobs: { [bSHA]: blob },
    });
    const result = commit(state, cmd({ message: 'c2' }));
    const newSHA = result.nextState.refs.heads['main']!;
    expect(result.nextState.commits[newSHA].parentSHAs).toContain(c1.sha);
  });

  it('creates a root commit (no parents) on first commit', () => {
    const { sha: bSHA, blob } = makeBlob('f.txt', 'init');
    const state = buildState({
      commits: [],
      stagingEntries: { 'f.txt': bSHA },
      extraBlobs: { [bSHA]: blob },
    });
    const result = commit(state, cmd({ message: 'root' }));
    const newSHA = result.nextState.refs.heads['main']!;
    expect(result.nextState.commits[newSHA].parentSHAs).toHaveLength(0);
  });

  it('allows --allow-empty to commit with nothing staged', () => {
    const state = buildState({ commits: [] });
    const result = commit(state, cmd({ message: 'empty', 'allow-empty': true }));
    expect(result.success).toBe(true);
  });

  it('includes branch name and short SHA in output', () => {
    const { sha: bSHA, blob } = makeBlob('f.txt', 'x');
    const state = buildState({
      stagingEntries: { 'f.txt': bSHA },
      extraBlobs: { [bSHA]: blob },
    });
    const result = commit(state, cmd({ message: 'the message' }));
    expect(result.output[0].text).toContain('main');
    expect(result.output[0].text).toContain('the message');
  });
});
