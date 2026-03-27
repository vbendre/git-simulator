import { describe, it, expect } from 'vitest';
import { diff } from '../../commands/diff';
import { buildState, makeCommit, makeBlob } from '../helpers';

const cmd = (flags: Record<string, string | boolean> = {}) => ({
  raw: 'git diff',
  subcommand: 'diff',
  args: [],
  flags,
});

describe('git diff', () => {
  it('fails on uninitialised repo', () => {
    const state = buildState({ initialised: false });
    expect(diff(state, cmd()).success).toBe(false);
  });

  it('returns empty output when working tree is clean', () => {
    const c1 = makeCommit({ message: 'init' });
    const state = buildState({ commits: [c1] });
    const result = diff(state, cmd());
    expect(result.success).toBe(true);
    expect(result.output).toHaveLength(0);
  });

  it('shows modified working tree files', () => {
    const state = buildState({
      workingTree: { 'a.txt': { path: 'a.txt', content: 'changed', status: 'modified' } },
    });
    const result = diff(state, cmd());
    expect(result.output.some((l) => l.text.startsWith('diff --git'))).toBe(true);
    expect(result.output.some((l) => l.text.includes('a.txt'))).toBe(true);
  });

  it('shows staged new file with --cached', () => {
    const { sha: bSHA, blob } = makeBlob('new.txt', 'content');
    const state = buildState({
      stagingEntries: { 'new.txt': bSHA },
      extraBlobs: { [bSHA]: blob },
    });
    const result = diff(state, cmd({ cached: true }));
    expect(result.output.some((l) => l.text.includes('new.txt'))).toBe(true);
    expect(result.output.some((l) => l.text.includes('new file'))).toBe(true);
  });

  it('shows deleted file with --cached when staging is empty but commit has the file', () => {
    const c1 = makeCommit({ message: 'init', files: { 'old.txt': 'content' } });
    const state = buildState({ commits: [c1], stagingEntries: {} });
    const result = diff(state, cmd({ cached: true }));
    expect(result.output.some((l) => l.text.includes('old.txt'))).toBe(true);
    expect(result.output.some((l) => l.text.includes('deleted'))).toBe(true);
  });

  it('does not mutate state', () => {
    const state = buildState({});
    const result = diff(state, cmd());
    expect(result.nextState).toBe(state);
  });
});
