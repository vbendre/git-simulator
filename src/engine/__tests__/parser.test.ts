import { describe, it, expect } from 'vitest';
import { parseCommand, isParseError } from '../parser';

function parse(raw: string) {
  const result = parseCommand(raw);
  if (isParseError(result)) throw new Error('Unexpected parse error: ' + result.message);
  return result;
}

describe('parseCommand', () => {
  it('returns parse error for empty input', () => {
    const result = parseCommand('');
    expect(isParseError(result)).toBe(true);
  });

  it('returns parse error for non-git command', () => {
    const result = parseCommand('npm install');
    expect(isParseError(result)).toBe(true);
    if (isParseError(result)) expect(result.message).toContain('npm');
  });

  it('returns parse error for bare "git" with no subcommand', () => {
    const result = parseCommand('git');
    expect(isParseError(result)).toBe(true);
  });

  it('parses a simple subcommand', () => {
    const cmd = parse('git init');
    expect(cmd.subcommand).toBe('init');
    expect(cmd.args).toEqual([]);
    expect(cmd.flags).toEqual({});
  });

  it('parses positional args', () => {
    const cmd = parse('git checkout main');
    expect(cmd.subcommand).toBe('checkout');
    expect(cmd.args).toEqual(['main']);
  });

  it('parses multiple positional args', () => {
    const cmd = parse('git remote add origin https://example.com');
    expect(cmd.subcommand).toBe('remote');
    expect(cmd.args).toEqual(['add', 'origin', 'https://example.com']);
  });

  it('parses -m flag with double-quoted value', () => {
    const cmd = parse('git commit -m "initial commit"');
    expect(cmd.flags['message']).toBe('initial commit');
  });

  it('parses -m flag with single-quoted value', () => {
    const cmd = parse("git commit -m 'add feature'");
    expect(cmd.flags['message']).toBe('add feature');
  });

  it('parses --long-flag as boolean true', () => {
    const cmd = parse('git merge feature --no-ff');
    expect(cmd.flags['no-ff']).toBe(true);
  });

  it('parses --long-flag with value', () => {
    const cmd = parse('git log --format oneline');
    expect(cmd.flags['format']).toBe('oneline');
  });

  it('maps -b short flag to "branch"', () => {
    const cmd = parse('git checkout -b feature');
    expect(cmd.flags['branch']).toBe(true);
    expect(cmd.args).toEqual(['feature']);
  });

  it('maps -d to "delete"', () => {
    const cmd = parse('git branch -d old');
    expect(cmd.flags['delete']).toBe(true);
    expect(cmd.args).toEqual(['old']);
  });

  it('maps -D to "forceDelete"', () => {
    const cmd = parse('git branch -D old');
    expect(cmd.flags['forceDelete']).toBe(true);
  });

  it('parses -n flag correctly (not mapped to dryRun)', () => {
    const cmd = parse('git log -n 5');
    expect(cmd.flags['n']).toBe('5');
  });

  it('keeps quoted string with spaces as a single arg', () => {
    const cmd = parse('git commit -m "fix: broken link in README"');
    expect(cmd.flags['message']).toBe('fix: broken link in README');
  });

  it('handles --cached boolean flag', () => {
    const cmd = parse('git diff --cached');
    expect(cmd.flags['cached']).toBe(true);
  });

  it('preserves raw input', () => {
    const raw = 'git commit -m "test"';
    const cmd = parse(raw);
    expect(cmd.raw).toBe(raw);
  });

  it('trims leading/trailing whitespace', () => {
    const cmd = parse('  git status  ');
    expect(cmd.subcommand).toBe('status');
  });
});
