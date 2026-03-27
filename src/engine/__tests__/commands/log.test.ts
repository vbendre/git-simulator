import { describe, it, expect } from 'vitest';
import { log } from '../../commands/log';
import { buildState, makeCommit } from '../helpers';

const cmd = (flags: Record<string, string | boolean> = {}) => ({
  raw: 'git log',
  subcommand: 'log',
  args: [],
  flags,
});

describe('git log', () => {
  it('reports no commits on empty branch', () => {
    const state = buildState({ commits: [] });
    const result = log(state, cmd());
    expect(result.success).toBe(true);
    expect(result.output[0].text).toContain('does not have any commits yet');
  });

  it('outputs full log format by default', () => {
    const c1 = makeCommit({ message: 'initial commit' });
    const state = buildState({ commits: [c1] });
    const result = log(state, cmd());
    const texts = result.output.map((l) => l.text);
    expect(texts.some((t) => t.startsWith('commit '))).toBe(true);
    expect(texts.some((t) => t.includes('initial commit'))).toBe(true);
    expect(texts.some((t) => t.startsWith('Author:'))).toBe(true);
  });

  it('outputs one line per commit with --oneline', () => {
    const c1 = makeCommit({ message: 'first' });
    const c2 = makeCommit({ message: 'second', parentSHAs: [c1.sha] });
    const state = buildState({ commits: [c1, c2] });
    const result = log(state, cmd({ oneline: true }));
    expect(result.output).toHaveLength(2);
    expect(result.output[0].text).toContain('second');
    expect(result.output[1].text).toContain('first');
  });

  it('limits output with -n flag', () => {
    const c1 = makeCommit({ message: 'c1' });
    const c2 = makeCommit({ message: 'c2', parentSHAs: [c1.sha] });
    const c3 = makeCommit({ message: 'c3', parentSHAs: [c2.sha] });
    const state = buildState({ commits: [c1, c2, c3] });
    const result = log(state, cmd({ n: '1' }));
    const commitLines = result.output.filter((l) => l.text.startsWith('commit '));
    expect(commitLines).toHaveLength(1);
  });

  it('does not mutate state', () => {
    const c1 = makeCommit({ message: 'c1' });
    const state = buildState({ commits: [c1] });
    const result = log(state, cmd());
    expect(result.nextState).toBe(state);
  });
});
