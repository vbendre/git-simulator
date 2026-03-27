import { describe, it, expect } from 'vitest';
import { checkout } from '../../commands/checkout';
import { buildState, makeCommit } from '../helpers';

const cmd = (args: string[], flags: Record<string, string | boolean> = {}) => ({
  raw: 'git checkout',
  subcommand: 'checkout',
  args,
  flags,
});

describe('git checkout', () => {
  it('fails on uninitialised repo', () => {
    const state = buildState({ initialised: false });
    expect(checkout(state, cmd(['main'])).success).toBe(false);
  });

  it('fails with no target specified', () => {
    const state = buildState({});
    expect(checkout(state, cmd([])).success).toBe(false);
  });

  it('switches to an existing branch', () => {
    const c1 = makeCommit({ message: 'init' });
    const state = buildState({ commits: [c1], branches: { feature: c1.sha } });
    const result = checkout(state, cmd(['feature']));
    expect(result.success).toBe(true);
    expect(result.nextState.HEAD).toEqual({ kind: 'branch', name: 'feature' });
  });

  it('creates and switches to a new branch with -b', () => {
    const c1 = makeCommit({ message: 'init' });
    const state = buildState({ commits: [c1] });
    const result = checkout(state, cmd(['newbranch'], { branch: true }));
    expect(result.success).toBe(true);
    expect(result.nextState.HEAD).toEqual({ kind: 'branch', name: 'newbranch' });
    expect(result.nextState.refs.heads['newbranch']).toBe(c1.sha);
  });

  it('fails -b when branch already exists', () => {
    const c1 = makeCommit({ message: 'init' });
    const state = buildState({ commits: [c1], branches: { existing: c1.sha } });
    expect(checkout(state, cmd(['existing'], { branch: true })).success).toBe(false);
  });

  it('detaches HEAD when checking out a commit SHA directly', () => {
    const c1 = makeCommit({ message: 'init' });
    const state = buildState({ commits: [c1] });
    const result = checkout(state, cmd([c1.sha]));
    expect(result.success).toBe(true);
    expect(result.nextState.HEAD).toEqual({ kind: 'detached', sha: c1.sha });
  });

  it('fails to checkout unknown branch', () => {
    const state = buildState({});
    expect(checkout(state, cmd(['nonexistent'])).success).toBe(false);
  });

  it('output mentions the branch name on switch', () => {
    const c1 = makeCommit({ message: 'init' });
    const state = buildState({ commits: [c1], branches: { feature: c1.sha } });
    const result = checkout(state, cmd(['feature']));
    expect(result.output[0].text).toContain('feature');
  });
});
