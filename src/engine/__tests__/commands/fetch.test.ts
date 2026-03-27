import { describe, it, expect } from 'vitest';
import { fetch } from '../../commands/fetch';
import { buildState, makeCommit } from '../helpers';

const cmd = (args: string[]) => ({ raw: 'git fetch', subcommand: 'fetch', args, flags: {} });

describe('git fetch', () => {
  it('fails on uninitialised repo', () => {
    const state = buildState({ initialised: false });
    expect(fetch(state, cmd(['origin'])).success).toBe(false);
  });

  it('fails when remote does not exist', () => {
    const state = buildState({});
    expect(fetch(state, cmd(['origin'])).success).toBe(false);
  });

  it('syncs remote tracking refs', () => {
    const c1 = makeCommit({ message: 'init' });
    const state = buildState({
      commits: [c1],
      remotes: { origin: { name: 'origin', url: 'https://a.com', refs: { main: c1.sha } } },
    });
    const result = fetch(state, cmd(['origin']));
    expect(result.success).toBe(true);
    expect(result.nextState.refs.remotes['origin']['main']).toBe(c1.sha);
  });

  it('outputs "[new branch]" for a branch not previously tracked', () => {
    const c1 = makeCommit({ message: 'init' });
    const state = buildState({
      commits: [c1],
      remotes: { origin: { name: 'origin', url: 'https://a.com', refs: { main: c1.sha } } },
    });
    const result = fetch(state, cmd(['origin']));
    expect(result.output.some((l) => l.text.includes('[new branch]'))).toBe(true);
  });

  it('reports "Already up to date" when nothing changed', () => {
    const c1 = makeCommit({ message: 'init' });
    const state = buildState({
      commits: [c1],
      remotes: { origin: { name: 'origin', url: 'https://a.com', refs: { main: c1.sha } } },
      remoteRefs: { origin: { main: c1.sha } },
    });
    const result = fetch(state, cmd(['origin']));
    expect(result.output[0].text).toBe('Already up to date.');
  });
});
