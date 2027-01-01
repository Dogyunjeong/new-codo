import { describe, expect, it } from 'vitest';
import { canSessionHaveEnded } from './endedSession';

describe('canSessionHaveEnded', () => {
  it.each(['wrongCredentials', 'wrongAccount', 'unknown'] as const)('is possible after %s', (code) => {
    expect(canSessionHaveEnded(code)).toBe(true);
  });

  it.each(['cancelled', 'offline', 'tooManyAttempts'] as const)('is not asked after %s', (code) => {
    expect(canSessionHaveEnded(code)).toBe(false);
  });
});
