import { describe, it, expect } from 'vitest';
import { add } from '../../commands/add';
import { buildState } from '../helpers';

const cmd = (args: string[], flags: Record<string, string | boolean> = {}) => ({
  raw: 'git add',
  subcommand: 'add',
  args,
  flags,
});

describe('git add', () => {
  it('fails on uninitialised repo', () => {
    const state = buildState({ initialised: false });
    expect(add(state, cmd(['.'])).success).toBe(false);
  });

  it('stages a new file from an empty working tree (simulator flow)', () => {
    const state = buildState({ commits: [] });
    const result = add(state, cmd(['README.md']));
    expect(result.success).toBe(true);
    expect(result.nextState.stagingArea.entries['README.md']).toBeDefined();
  });

  it('stages all modified files with "git add ."', () => {
    const state = buildState({
      workingTree: {
        'a.txt': { path: 'a.txt', content: 'hi', status: 'modified' },
        'b.txt': { path: 'b.txt', content: 'bye', status: 'modified' },
      },
    });
    const result = add(state, cmd(['.']));
    expect(result.success).toBe(true);
    expect(Object.keys(result.nextState.stagingArea.entries)).toContain('a.txt');
    expect(Object.keys(result.nextState.stagingArea.entries)).toContain('b.txt');
  });

  it('stages all files with --all flag', () => {
    const state = buildState({
      workingTree: {
        'x.ts': { path: 'x.ts', content: 'export {}', status: 'untracked' },
      },
    });
    const result = add(state, cmd([], { all: true }));
    expect(result.success).toBe(true);
    expect(result.nextState.stagingArea.entries['x.ts']).toBeDefined();
  });

  it('does not stage already-clean files', () => {
    const state = buildState({
      workingTree: {
        'clean.ts': { path: 'clean.ts', content: 'x', status: 'clean' },
      },
    });
    const result = add(state, cmd(['.']));
    expect(result.nextState.stagingArea.entries['clean.ts']).toBeUndefined();
  });

  it('fails with no args and no --all flag', () => {
    const state = buildState({ commits: [] });
    const result = add(state, cmd([]));
    expect(result.success).toBe(false);
  });
});
