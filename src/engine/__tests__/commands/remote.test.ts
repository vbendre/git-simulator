import { describe, it, expect } from 'vitest';
import { remote } from '../../commands/remote';
import { buildState, makeCommit } from '../helpers';

const cmd = (args: string[]) => ({ raw: 'git remote', subcommand: 'remote', args, flags: {} });

describe('git remote', () => {
  it('fails on uninitialised repo', () => {
    const state = buildState({ initialised: false });
    expect(remote(state, cmd([])).success).toBe(false);
  });

  it('lists remotes with their URLs', () => {
    const state = buildState({
      remotes: { origin: { name: 'origin', url: 'https://github.com/user/repo.git', refs: {} } },
    });
    const result = remote(state, cmd(['-v']));
    expect(result.output.some((l) => l.text.includes('origin'))).toBe(true);
    expect(result.output.some((l) => l.text.includes('https://github.com/user/repo.git'))).toBe(true);
  });

  it('adds a new remote', () => {
    const state = buildState({});
    const result = remote(state, cmd(['add', 'upstream', 'https://example.com/upstream.git']));
    expect(result.success).toBe(true);
    expect(result.nextState.remotes['upstream']?.url).toBe('https://example.com/upstream.git');
  });

  it('fails to add a remote that already exists', () => {
    const state = buildState({
      remotes: { origin: { name: 'origin', url: 'https://a.com', refs: {} } },
    });
    expect(remote(state, cmd(['add', 'origin', 'https://b.com'])).success).toBe(false);
  });

  it('removes an existing remote', () => {
    const state = buildState({
      remotes: { origin: { name: 'origin', url: 'https://a.com', refs: {} } },
    });
    const result = remote(state, cmd(['remove', 'origin']));
    expect(result.success).toBe(true);
    expect(result.nextState.remotes['origin']).toBeUndefined();
  });

  it('removes remote tracking refs when remote is deleted', () => {
    const state = buildState({
      remotes: { origin: { name: 'origin', url: 'https://a.com', refs: {} } },
      remoteRefs: { origin: { main: 'abc1234' } },
    });
    const result = remote(state, cmd(['remove', 'origin']));
    expect(result.nextState.refs.remotes['origin']).toBeUndefined();
  });

  it('fails to remove a non-existent remote', () => {
    const state = buildState({});
    expect(remote(state, cmd(['remove', 'ghost'])).success).toBe(false);
  });

  it('fails to add remote without url argument', () => {
    const state = buildState({});
    expect(remote(state, cmd(['add', 'origin'])).success).toBe(false);
  });
});
