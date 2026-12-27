import { AsyncLocalStorage } from 'node:async_hooks';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { runInSequence } from '../../../../packages/shared-api-controllers/src/firestore/chunks.mts';
import { setUpEmulatorUsers } from '../support/emulatorUsers.mts';
import { createJourneyWithStep, stepRequest } from '../support/journeyWithStep.mts';
import { findPathsWith } from '../support/storedTraces.mts';
import { removeRequestHooks, requestHooks } from '../support/watchedFirebase.mts';

vi.mock('firebase/firestore', async (importOriginal) => {
  const { watchFirestore } = await import('../support/watchedFirebase.mts');
  return watchFirestore(await importOriginal());
});

vi.mock('firebase/storage', async (importOriginal) => {
  const { watchStorage } = await import('../support/watchedFirebase.mts');
  return watchStorage(await importOriginal());
});

const createUsers = setUpEmulatorUsers();

afterEach(removeRequestHooks);

/** What people try is sometimes refused, for example when the step is already gone. */
const tryOneByOne = (actions: (() => Promise<unknown>)[]): Promise<void> =>
  runInSequence(actions, async (act) => {
    await act().catch(() => undefined);
  });

/** Tells the requests that the actions send from those of the deletion. */
const requestsOfActions = new AsyncLocalStorage<true>();

/**
 * Lets the deletion send its requests one at a time, and acts before each of them. Never
 * during one: when a query finds a document that is written at the same moment, the
 * emulator breaks the connection of that client, which then waits for up to a minute.
 */
const actBeforeEveryRequest = (act: () => Promise<unknown>): void => {
  let lastRequest: Promise<unknown> = Promise.resolve();

  requestHooks.around = (send) => {
    if (requestsOfActions.getStore()) {
      return send();
    }

    const request = lastRequest.then(() => requestsOfActions.run(true, act)).then(send);
    lastRequest = request.catch(() => undefined);
    return request;
  };
};

describe('while an account is being deleted', () => {
  it('nothing that other people add stays behind', async () => {
    const [leaver, friend, fan] = await createUsers('leaver', 'friend', 'fan');
    const { step } = await createJourneyWithStep(leaver);
    const { journeyId } = await createJourneyWithStep(friend);

    actBeforeEveryRequest(() =>
      tryOneByOne([
        () => fan.reactions.setStepLiked(step.id, true),
        () => fan.comments.addComment(step.id, 'Hello'),
        () => fan.profiles.followUser(leaver.uid),
        () => friend.profiles.followUser(leaver.uid),
        () => friend.posts.createStep(stepRequest(journeyId, { inspiredFromStepId: step.id })),
      ]),
    );
    await leaver.accountDeletion.deleteAccountData(leaver.uid);
    removeRequestHooks();

    expect(await findPathsWith([leaver.uid])).toEqual([`users/${leaver.uid}/private/account`]);
    // Steps that were inspired by the deleted one keep its id, but no reaction is left under it.
    const pathsWithStepId = await findPathsWith([step.id]);
    expect(pathsWithStepId.length).toBeGreaterThan(0);
    expect(pathsWithStepId.filter((path) => path.startsWith(`posts/${step.id}`))).toEqual([]);
    expect((await fan.profiles.getProfile(fan.uid))?.followingCount).toBe(0);
    expect((await friend.profiles.getProfile(friend.uid))?.followingCount).toBe(0);
  });

  it.each(['hidden', 'deleted'])(
    'a step can be %s in the middle of removing a like',
    async (change) => {
      const [leaver, author] = await createUsers('leaver', 'author');
      const { step, journeyId } = await createJourneyWithStep(author);
      await leaver.reactions.setStepLiked(step.id, true);
      await leaver.comments.addComment(step.id, 'Nice');

      const changeStep = vi.fn(async () => {
        if (change === 'deleted') {
          return author.posts.deleteStep(step.id);
        }

        await author.profiles.updateJourney(journeyId, { isPrivate: true });
      });
      requestHooks.after = async (name) => {
        if (name === 'getDocFromServer' && changeStep.mock.calls.length === 0) {
          await changeStep();
        }
      };
      await leaver.accountDeletion.deleteAccountData(leaver.uid);
      removeRequestHooks();

      expect(changeStep).toHaveBeenCalledOnce();
      expect(await findPathsWith([leaver.uid])).toEqual([`users/${leaver.uid}/private/account`]);
      const remainingStep = await author.posts.getStep(step.id);
      expect(remainingStep?.likesCount ?? 0).toBe(0);
      expect(remainingStep?.commentsCount ?? 0).toBe(0);
    },
  );

  // Its sign-in stays valid for up to an hour after the login is gone.
  it('nothing that another device of the same person adds stays behind', async () => {
    const [leaver, author, opponent] = await createUsers('leaver', 'author', 'opponent');
    const { step } = await createJourneyWithStep(author);
    const addFromOtherDevice = () =>
      tryOneByOne([
        () => leaver.reactions.setStepSaved(step.id, true),
        () => leaver.reactions.setStepLiked(step.id, true),
        () => leaver.comments.addComment(step.id, 'Hello'),
        () => leaver.safety.blockUser(opponent.uid),
      ]);

    actBeforeEveryRequest(addFromOtherDevice);
    await leaver.accountDeletion.deleteAccountData(leaver.uid);
    await leaver.accountDeletion.removeDeletionMark(leaver.uid);
    removeRequestHooks();
    await addFromOtherDevice();

    expect(await findPathsWith([leaver.uid])).toEqual([]);
    expect(await author.posts.getStep(step.id)).toMatchObject({ likesCount: 0, commentsCount: 0 });
  });
});
