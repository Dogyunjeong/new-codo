import type { User as FirebaseUser } from 'firebase/auth';
import { describe, expect, it, vi } from 'vitest';
import { isLinkedToApple } from './linkedProviders';

vi.mock('firebase/auth', () => ({ EmailAuthProvider: {}, GoogleAuthProvider: {} }));

const createFirebaseUser = (...providerIds: string[]): FirebaseUser =>
  ({ providerData: providerIds.map((providerId) => ({ providerId })) }) as FirebaseUser;

describe('isLinkedToApple', () => {
  it('looks at every linked provider', () => {
    expect(isLinkedToApple(createFirebaseUser('google.com', 'apple.com'))).toBe(true);
    expect(isLinkedToApple(createFirebaseUser('google.com'))).toBe(false);
  });
});
