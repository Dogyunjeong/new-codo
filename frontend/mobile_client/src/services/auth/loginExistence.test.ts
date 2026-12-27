import { describe, expect, it } from 'vitest';
import { canLoginBeGone } from './loginExistence';

describe('canLoginBeGone', () => {
  it.each(['wrongCredentials', 'wrongAccount', 'unknown'] as const)('is possible after %s', (code) => {
    expect(canLoginBeGone(code)).toBe(true);
  });

  it.each(['cancelled', 'offline', 'tooManyAttempts'] as const)('is not asked after %s', (code) => {
    expect(canLoginBeGone(code)).toBe(false);
  });
});
