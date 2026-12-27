import { describe, expect, it } from 'vitest';
import type { Session } from '../AuthService';
import {
  getSessionStatus,
  shouldLoadProfileAgain,
  withFailedDeletion,
  withoutSessionOf,
} from './sessionStatus';

const createSession = (changes: Partial<Session> = {}): Session =>
  ({
    firebaseUser: { uid: 'robin' },
    isUsernameChosen: true,
    isProfileLoaded: true,
    failedSignUpUsername: null,
    isDeletionUnfinished: false,
    ...changes,
  }) as Session;

const NOTHING = {
  isAuthenticated: false,
  isUsernameChoicePending: false,
  isDeletionUnfinished: false,
};

describe('getSessionStatus', () => {
  it('has nothing to show for someone who is signed out', () => {
    expect(getSessionStatus(null)).toEqual(NOTHING);
  });

  it('opens the app once the username is chosen', () => {
    expect(getSessionStatus(createSession())).toEqual({ ...NOTHING, isAuthenticated: true });
  });

  it('asks for the username first', () => {
    expect(getSessionStatus(createSession({ isUsernameChosen: false }))).toEqual({
      ...NOTHING,
      isUsernameChoicePending: true,
    });
  });

  it.each([true, false])(
    'neither opens the app nor asks for a username when a deletion is unfinished (username chosen: %s)',
    (isUsernameChosen) => {
      const session = createSession({ isUsernameChosen, isDeletionUnfinished: true });

      expect(getSessionStatus(session)).toEqual({ ...NOTHING, isDeletionUnfinished: true });
    },
  );
});

describe('shouldLoadProfileAgain', () => {
  it('only tries again while the profile is missing', () => {
    expect(shouldLoadProfileAgain(createSession({ isProfileLoaded: false }), false)).toBe(true);
    expect(shouldLoadProfileAgain(createSession(), false)).toBe(false);
  });

  it('waits while the account is being deleted', () => {
    expect(shouldLoadProfileAgain(createSession({ isProfileLoaded: false }), true)).toBe(false);
  });
});

describe('withFailedDeletion', () => {
  it.each(['content', 'login'] as const)('leaves only finishing it after %s failed', (failedStep) => {
    const session = withFailedDeletion(createSession(), 'robin', failedStep);

    expect(getSessionStatus(session).isDeletionUnfinished).toBe(true);
  });

  it('keeps the app open when nothing was deleted', () => {
    const session = createSession();

    expect(withFailedDeletion(session, 'robin', 'start')).toBe(session);
  });

  it('leaves the session of someone else alone', () => {
    const session = createSession();

    expect(withFailedDeletion(session, 'sam', 'content')).toBe(session);
  });

  it('does not bring back someone who signed out meanwhile', () => {
    expect(withFailedDeletion(null, 'robin', 'content')).toBeNull();
  });
});

describe('withoutSessionOf', () => {
  it('ends only the session of the deleted account', () => {
    const session = createSession();

    expect(withoutSessionOf(session, 'robin')).toBeNull();
    expect(withoutSessionOf(session, 'sam')).toBe(session);
  });
});
