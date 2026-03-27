import { describe, it, expect } from 'vitest';
import { status } from '../../commands/status';
import { buildState, makeCommit, makeBlob } from '../helpers';

const cmd = () => ({ raw: 'git status', subcommand: 'status', args: [], flags: {} });

describe('git status', () => {
  it('fails on uninitialised repo', () => {
    const state = buildState({ initialised: false });
    expect(status(state, cmd()).success).toBe(false);
  });

  it('shows branch name and no commits yet on empty repo', () => {
    const state = buildState({ commits: [] });
    const result = status(state, cmd());
    const texts = result.output.map((l) => l.text);
    expect(texts).toContain('On branch main');
    expect(texts).toContain('No commits yet');
  });

  it('reports nothing to commit on clean repo', () => {
    const c1 = makeCommit({ message: 'init' });
    const state = buildState({ commits: [c1] });
    const result = status(state, cmd());
    expect(result.output.some((l) => l.text.includes('nothing to commit'))).toBe(true);
  });

  it('lists staged files under "Changes to be committed"', () => {
    const { sha: bSHA } = makeBlob('new.txt', 'content');
    const state = buildState({ stagingEntries: { 'new.txt': bSHA } });
    const result = status(state, cmd());
    const texts = result.output.map((l) => l.text);
    expect(texts).toContain('Changes to be committed:');
    expect(texts.some((t) => t.includes('new.txt'))).toBe(true);
  });

  it('lists modified files under "Changes not staged for commit"', () => {
    const state = buildState({
      workingTree: { 'a.txt': { path: 'a.txt', content: 'modified', status: 'modified' } },
    });
    const result = status(state, cmd());
    const texts = result.output.map((l) => l.text);
    expect(texts).toContain('Changes not staged for commit:');
    expect(texts.some((t) => t.includes('a.txt'))).toBe(true);
  });

  it('lists untracked files', () => {
    const state = buildState({
      workingTree: { 'new.ts': { path: 'new.ts', content: 'x', status: 'untracked' } },
    });
    const result = status(state, cmd());
    const texts = result.output.map((l) => l.text);
    expect(texts).toContain('Untracked files:');
    expect(texts.some((t) => t.includes('new.ts'))).toBe(true);
  });

  it('shows detached HEAD state', () => {
    const c1 = makeCommit({ message: 'init' });
    const state = buildState({ commits: [c1], detachedAt: c1.sha });
    const result = status(state, cmd());
    expect(result.output[0].text).toContain('HEAD detached at');
  });

  it('does not mutate state', () => {
    const c1 = makeCommit({ message: 'init' });
    const state = buildState({ commits: [c1] });
    const result = status(state, cmd());
    expect(result.nextState).toBe(state);
  });
});
