import { describe, expect, it } from 'vitest';
import { describeError, isUserFacingError, LeetBroError } from '../../../src/utils/errors';
import { LeetCodeAuthError, LeetCodeRateLimitError } from '../../../src/leetcode/errors';

describe('error utilities', () => {
  it('marks application errors as user-facing', () => {
    expect(isUserFacingError(new LeetBroError('x', 'not-signed-in'))).toBe(true);
    expect(isUserFacingError(new LeetCodeAuthError())).toBe(true);
    expect(isUserFacingError(new Error('plain'))).toBe(false);
  });

  it('extracts user messages from user-facing errors', () => {
    const error = new LeetBroError('no session', 'not-signed-in', 'Please sign in first.');
    const described = describeError(error);
    expect(described.userMessage).toBe('Please sign in first.');
    expect(described.detail).toContain('no session');
  });

  it('falls back to the raw message for plain errors', () => {
    const described = describeError(new TypeError('boom'));
    expect(described.userMessage).toBe('boom');
  });

  it('handles non-Error values', () => {
    expect(describeError('just a string').userMessage).toBe('just a string');
    expect(describeError(undefined).userMessage).toBe('undefined');
  });

  it('provides friendly rate-limit messaging', () => {
    const error = new LeetCodeRateLimitError();
    expect(error.userMessage).toContain('rate limiting');
  });
});