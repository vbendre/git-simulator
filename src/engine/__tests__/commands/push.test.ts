import { describe, it, expect } from 'vitest';
import { push } from '../../commands/push';
import { buildState, makeCommit } from '../helpers';

const cmd = (args: string[], flags: Record<string, string | boolean> = {}) => ({
  raw: 'git push',
  subcommand: 'push',
  args,
  flags,
});

describe('git push', () => {
  it('fails on uninitialised repo', () => {
    const state = buildState({ initialised: false });
    expect(push(state, cmd([])).success).toBe(false);
  });

  it('fails when remote does not exist', () => {
    const c1 = makeCommit({ message: 'init' });
    const state = buildState({ commits: [c1] });
    expect(push(state, cmd(['origin'])).success).toBe(false);
  });

  it('updates remote.refs with the local branch SHA', () => {
    const c1 = makeCommit({ message: 'init' });
    const state = buildState({
      commits: [c1],
      remotes: { origin: { name: 'origin', url: 'https://a.com', refs: {} } },
    });
    const result = push(state, cmd(['origin', 'main']));
    expect(result.success).toBe(true);
    expect(result.nextState.remotes['origin'].refs['main']).toBe(c1.sha);
  });

  it('updates remote tracking refs after push', () => {
    const c1 = makeCommit({ message: 'init' });
    const state = buildState({
      commits: [c1],
      remotes: { origin: { name: 'origin', url: 'https://a.com', refs: {} } },
    });
    const result = push(state, cmd(['origin', 'main']));
    expect(result.nextState.refs.remotes['origin']['main']).toBe(c1.sha);
  });

  it('fails with detached HEAD', () => {
    const c1 = makeCommit({ message: 'init' });
    const state = buildState({
      commits: [c1],
      detachedAt: c1.sha,
      remotes: { origin: { name: 'origin', url: 'https://a.com', refs: {} } },
    });
    expect(push(state, cmd([])).success).toBe(false);
  });

  it('fails when the local branch has no commits', () => {
    const state = buildState({
      commits: [],
      remotes: { origin: { name: 'origin', url: 'https://a.com', refs: {} } },
    });
    expect(push(state, cmd(['origin', 'main'])).success).toBe(false);
  });
});
