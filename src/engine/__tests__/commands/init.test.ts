import { describe, it, expect } from 'vitest';
import { init } from '../../commands/init';
import { buildState } from '../helpers';

describe('git init', () => {
  it('initialises an uninitialised repo', () => {
    const state = buildState({ initialised: false });
    const result = init(state, { raw: 'git init', subcommand: 'init', args: [], flags: {} });
    expect(result.success).toBe(true);
    expect(result.nextState.initialised).toBe(true);
    expect(result.output[0].text).toContain('Initialized empty Git repository');
  });

  it('reinitialises an already-initialised repo without error', () => {
    const state = buildState({ initialised: true });
    const result = init(state, { raw: 'git init', subcommand: 'init', args: [], flags: {} });
    expect(result.success).toBe(true);
    expect(result.output[0].text).toContain('Reinitialized');
  });

  it('does not alter existing commits or refs on reinit', () => {
    const state = buildState({ initialised: true });
    const result = init(state, { raw: 'git init', subcommand: 'init', args: [], flags: {} });
    expect(result.nextState.commits).toEqual(state.commits);
    expect(result.nextState.refs).toEqual(state.refs);
  });
});
