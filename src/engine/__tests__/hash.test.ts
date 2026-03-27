import { describe, it, expect } from 'vitest';
import { generateSHA, shortSHA } from '../hash';

describe('generateSHA', () => {
  it('returns a hex string of at least 7 chars', () => {
    expect(generateSHA('hello')).toMatch(/^[0-9a-f]+$/);
    expect(generateSHA('hello').length).toBeGreaterThanOrEqual(7);
  });

  it('is deterministic — same input produces same output', () => {
    expect(generateSHA('test-input')).toBe(generateSHA('test-input'));
    expect(generateSHA('')).toBe(generateSHA(''));
  });

  it('produces different output for different inputs', () => {
    expect(generateSHA('a')).not.toBe(generateSHA('b'));
    expect(generateSHA('commit:abc')).not.toBe(generateSHA('commit:def'));
  });

  it('produces different output when suffix changes', () => {
    expect(generateSHA('same-prefix:1')).not.toBe(generateSHA('same-prefix:2'));
  });
});

describe('shortSHA', () => {
  it('returns the first 7 characters', () => {
    const sha = generateSHA('hello');
    expect(shortSHA(sha)).toBe(sha.slice(0, 7));
    expect(shortSHA(sha)).toHaveLength(7);
  });
});
