import { describe, it, expect } from 'vitest';
import { branch } from '../../commands/branch';
import { buildState, makeCommit } from '../helpers';

const cmd = (args: string[], flags: Record<string, string | boolean> = {}) => ({
  raw: 'git branch',
  subcommand: 'branch',
  args,
  flags,
});

describe('git branch', () => {
  it('fails on uninitialised repo', () => {
    const state = buildState({ initialised: false });
    expect(branch(state, cmd(['feature'])).success).toBe(false);
  });

  it('creates a new branch at HEAD', () => {
    const c1 = makeCommit({ message: 'init' });
    const state = buildState({ commits: [c1] });
    const result = branch(state, cmd(['feature']));
    expect(result.success).toBe(true);
    expect(result.nextState.refs.heads['feature']).toBe(c1.sha);
  });

  it('fails when branch already exists', () => {
    const c1 = makeCommit({ message: 'init' });
    const state = buildState({ commits: [c1], branches: { feature: c1.sha } });
    expect(branch(state, cmd(['feature'])).success).toBe(false);
  });

  it('fails to create branch with no commits (no HEAD)', () => {
    const state = buildState({ commits: [] });
    expect(branch(state, cmd(['feature'])).success).toBe(false);
  });

  it('lists all branches', () => {
    const c1 = makeCommit({ message: 'init' });
    const state = buildState({ commits: [c1], branches: { feature: c1.sha } });
    const result = branch(state, cmd([]));
    const texts = result.output.map((l) => l.text);
    expect(texts.some((t) => t.includes('main'))).toBe(true);
    expect(texts.some((t) => t.includes('feature'))).toBe(true);
  });

  it('marks current branch with * in listing', () => {
    const c1 = makeCommit({ message: 'init' });
    const state = buildState({ commits: [c1] });
    const result = branch(state, cmd([]));
    expect(result.output.some((l) => l.text.startsWith('* main'))).toBe(true);
  });

  it('deletes an existing branch', () => {
    const c1 = makeCommit({ message: 'init' });
    const state = buildState({ commits: [c1], branches: { feature: c1.sha } });
    const result = branch(state, cmd(['feature'], { delete: true }));
    expect(result.success).toBe(true);
    expect(result.nextState.refs.heads['feature']).toBeUndefined();
  });

  it('cannot delete the current branch', () => {
    const c1 = makeCommit({ message: 'init' });
    const state = buildState({ commits: [c1] });
    expect(branch(state, cmd(['main'], { delete: true })).success).toBe(false);
  });

  it('fails to delete a non-existent branch', () => {
    const c1 = makeCommit({ message: 'init' });
    const state = buildState({ commits: [c1] });
    expect(branch(state, cmd(['ghost'], { delete: true })).success).toBe(false);
  });
});
