import { FirebaseError } from 'firebase/app';
import type { ProgressPost } from '@base/shared-types';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  findPostsWithPrivateQuote,
  getReadableQuotedPostIds,
} from '../../../../packages/shared-api-controllers/src/firestore/quotedPosts.mts';
import { resetServer, server, storedContext } from '../support/storedDocuments.mts';
import { day, inspiredBy, privateStep, storeStep } from '../support/storedSteps.mts';

/** How many requests get an answer before the connection is lost. */
const connection = vi.hoisted(() => ({ requestsLeft: Infinity }));

/** One query finds the public steps. What it does not find is asked for alone. */
vi.mock('firebase/firestore', async (importOriginal) => {
  const { readFromStoredDocuments } = await import('../support/storedDocuments.mts');
  const sdk = readFromStoredDocuments(await importOriginal());

  const useConnection = (): void => {
    if (connection.requestsLeft === 0) {
      throw new FirebaseError('unavailable', 'No connection');
    }

    connection.requestsLeft -= 1;
  };

  return {
    ...sdk,
    getDoc: async (ref: Parameters<typeof sdk.getDoc>[0]) => {
      useConnection();
      return sdk.getDoc(ref);
    },
    getDocsFromServer: async (query: Parameters<typeof sdk.getDocsFromServer>[0]) => {
      useConnection();
      return sdk.getDocsFromServer(query);
    },
  };
});

const createAnswerTo = (stepId: string): ProgressPost =>
  ({ id: `answer to ${stepId}`, ...inspiredBy(stepId, 'author') }) as ProgressPost;

const toAnswerIds = (stepIds: string[]): Set<string> =>
  new Set(stepIds.map((stepId) => createAnswerTo(stepId).id));

beforeEach(() => {
  resetServer();
  connection.requestsLeft = Infinity;
  server.uid = 'reader';
});

describe('looking up quoted steps', () => {
  it('asks for many public ones at once, and for each of them once', async () => {
    const stepIds = Array.from({ length: 31 }, (_, index) => `step-${index}`);
    stepIds.forEach((stepId) => storeStep(stepId, { userId: 'author', createdAt: day(1) }));
    const answers = [...stepIds, ...stepIds].map(createAnswerTo);

    expect(await getReadableQuotedPostIds(storedContext, answers)).toEqual(new Set(stepIds));
    expect(server.requests).toEqual(['posts', 'posts']);
  });

  it('asks for nothing when no step quotes another one', async () => {
    const plainPost = { id: 'plain' } as ProgressPost;

    expect(await getReadableQuotedPostIds(storedContext, [plainPost])).toEqual(new Set());
    expect(server.requests).toEqual([]);
  });

  // A quote that is taken for a private one would be hidden, or even dropped for good.
  it.each([
    ['reading', 0, getReadableQuotedPostIds],
    ['reading', 1, getReadableQuotedPostIds],
    ['opening', 0, findPostsWithPrivateQuote],
  ])(
    'fails when %s the step that quotes them loses the connection after %i requests',
    async (_name, requestsLeft, lookUp) => {
      connection.requestsLeft = requestsLeft;

      await expect(lookUp(storedContext, [createAnswerTo('step')])).rejects.toMatchObject({
        code: 'unavailable',
      });
    },
  );
});

describe('the words of a quoted step', () => {
  // Nobody can tell whether the deleted one was private.
  const quotedStepIds = ['open', 'own-secret', 'secret', 'deleted', 'not/an/id'];

  beforeEach(() => {
    storeStep('open', { userId: 'author', createdAt: day(1) });
    storeStep('own-secret', { userId: 'reader', ...privateStep, createdAt: day(1) });
    storeStep('secret', { userId: 'author', ...privateStep, createdAt: day(1) });
  });

  it('are shown when it is public, or a private one of the reader', async () => {
    const answers = quotedStepIds.map(createAnswerTo);

    expect(await getReadableQuotedPostIds(storedContext, answers)).toEqual(
      new Set(['open', 'own-secret']),
    );
  });

  it('may become public with a step that opens only when they are public already', async () => {
    const openingPosts = quotedStepIds.map(createAnswerTo);

    expect(await findPostsWithPrivateQuote(storedContext, openingPosts)).toEqual(
      toAnswerIds(['own-secret', 'secret', 'deleted', 'not/an/id']),
    );
  });

  it('may also become public together with their own step', async () => {
    const openingPosts = [createAnswerTo('own-secret'), { id: 'own-secret' } as ProgressPost];

    expect(await findPostsWithPrivateQuote(storedContext, openingPosts)).toEqual(new Set());
  });
});
