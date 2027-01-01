import type { Journey, ProgressPost } from '@base/shared-types';
import { expect } from 'vitest';
import { server } from './storedDocuments.mts';

const getStored = <Entity,>(collection: string): (Entity & { id: string })[] =>
  [...server.documents]
    .filter(([path]) => path.startsWith(`${collection}/`) && path.split('/').length === 2)
    .map(([path, data]) => ({ ...data, id: path.split('/')[1] }) as Entity & { id: string });

const getTime = ({ happenedAt, createdAt }: ProgressPost): Date => happenedAt ?? createdAt;

const compareLatestFirst = (postA: ProgressPost, postB: ProgressPost): number =>
  getTime(postB).getTime() - getTime(postA).getTime() ||
  postB.createdAt.getTime() - postA.createdAt.getTime();

/** What journeys and users have to say about their steps, by path, counted anew. */
const getRightTotals = (): [path: string, totals: Record<string, unknown>][] => {
  const countedPosts = getStored<ProgressPost>('posts')
    .filter(({ isStepPrivate }) => isStepPrivate !== true)
    .sort(compareLatestFirst);
  const journeyTotals = getStored<Journey>('journeys').map(({ id }) => {
    const posts = countedPosts.filter(({ journeyId }) => journeyId === id);
    const [cover] = posts.flatMap(({ mediaFiles }) => mediaFiles ?? []);

    return [
      `journeys/${id}`,
      {
        stepsCount: posts.length,
        lastStepAt: posts[0] ? getTime(posts[0]) : null,
        ...(cover && { coverImageUrl: cover.originalUrl }),
      },
    ] as [string, Record<string, unknown>];
  });
  const userTotals = getStored('users').map(
    ({ id }) =>
      [
        `users/${id}`,
        { stepsCount: countedPosts.filter(({ userId }) => userId === id).length },
      ] as [string, Record<string, unknown>],
  );

  return [...journeyTotals, ...userTotals];
};

/** Lets every journey and user say what the app would have stored about the steps so far. */
export const storeRightTotals = (): void =>
  getRightTotals().forEach(([path, totals]) => {
    const { coverImageUrl: _oldCover, ...stored } = server.documents.get(path) ?? {};
    server.documents.set(path, { ...stored, ...totals });
  });

const isOfSignedInUser = (path: string): boolean =>
  path === `users/${server.uid}` || server.documents.get(path)?.userId === server.uid;

/**
 * Checks everything that other people can read against the steps: the totals of the
 * signed-in user leave out private steps, private steps cannot be read, and no public
 * step quotes one.
 */
export const expectDocumentsToAgree = (situation = ''): void => {
  getRightTotals()
    .filter(([path]) => isOfSignedInUser(path))
    .forEach(([path, totals]) => {
      const { stepsCount, lastStepAt, coverImageUrl } = server.documents.get(path) ?? {};
      expect({ stepsCount, lastStepAt, coverImageUrl }, `${path} ${situation}`).toEqual(totals);
    });

  getStored<ProgressPost>('posts').forEach((post) => {
    const journey = server.documents.get(`journeys/${post.journeyId}`);
    const quotedPost = server.documents.get(`posts/${post.inspiredBy?.stepId}`);

    expect(post.isPrivate, `the privacy of ${post.id} ${situation}`).toBe(
      Boolean(journey?.isPrivate || post.isStepPrivate),
    );
    expect(
      !post.isPrivate && quotedPost?.isPrivate === true,
      `${post.id} shows words of a private step ${situation}`,
    ).toBe(false);
  });
};
