import { limit, orderBy, where } from 'firebase/firestore';
import { fetchDocumentsByIds, getUsersById } from './documentLookups.mts';
import type { FirestoreContext } from './FirestoreContext.mts';
import { toVisiblePosts } from './hiddenUsers.mts';
import { snapshotsToEntities } from './mappers.mts';
import { onlyPublicPosts, postsQuery } from './postQueries.mts';
import { buildStepDetails } from './stepDetails.mts';
import { toStepExcerpt } from './stepExcerpts.mts';
import type { ProgressPost, StepDetails, StepOutcome, StoredUser } from './types.mts';
import { toAuthorDetails } from './userMappers.mts';
import { loadVisiblePost } from './visiblePosts.mts';

/**
 * Up to 30 inspiring posts share one query, and with it this limit. When they have more
 * answers together, the oldest are missing. So one busy post can leave the others in its
 * query with too few answers, or with none at all.
 */
const MAX_INSPIRED_POSTS_PER_QUERY = 300;

const MAX_PEOPLE_SHOWN = 3;

/** The outcome of a step that nobody answered. */
export const NO_OUTCOME: StepOutcome = { people: [], peopleCount: 0, latestStep: null };

interface InspiredPosts {
  /** Newest first for each of the inspiring steps. */
  inspiredPosts: ProgressPost[];
  authorsById: Map<string, StoredUser>;
}

/**
 * The public posts of other people that were inspired by some posts. Leaves out people
 * hidden by a block, those who deleted their account, and answers beyond the limit above.
 */
const fetchInspiredPosts = async (
  ctx: FirestoreContext,
  inspiringPosts: ProgressPost[],
  hiddenUserIds: Set<string>,
): Promise<InspiredPosts> => {
  const docs = await fetchDocumentsByIds(
    inspiringPosts.map(({ id }) => id),
    (inspiringPostIdChunk) =>
      postsQuery(
        ctx,
        onlyPublicPosts,
        where('inspiredFromPostId', 'in', inspiringPostIdChunk),
        orderBy('createdAt', 'desc'),
        limit(MAX_INSPIRED_POSTS_PER_QUERY),
      ),
  );
  const inspiringAuthorIds = new Map(inspiringPosts.map(({ id, userId }) => [id, userId]));
  const postsOfOthers = toVisiblePosts(
    snapshotsToEntities<ProgressPost>({ docs }),
    hiddenUserIds,
  ).filter((post) => post.userId !== inspiringAuthorIds.get(post.inspiredFromPostId ?? ''));
  const authorsById = await getUsersById(
    ctx,
    postsOfOthers.map(({ userId }) => userId),
  );

  return {
    inspiredPosts: postsOfOthers.filter(({ userId }) => authorsById.has(userId)),
    authorsById,
  };
};

const toStepOutcome = (
  inspiredPosts: ProgressPost[],
  authorsById: Map<string, StoredUser>,
): StepOutcome => {
  const [latestPost] = inspiredPosts;

  if (!latestPost) {
    return NO_OUTCOME;
  }

  const toAuthor = (userId: string) => toAuthorDetails(userId, authorsById.get(userId));
  const userIds = [...new Set(inspiredPosts.map(({ userId }) => userId))];

  return {
    people: userIds.slice(0, MAX_PEOPLE_SHOWN).map(toAuthor),
    peopleCount: userIds.length,
    latestStep: toStepExcerpt(latestPost, toAuthor(latestPost.userId)),
  };
};

/**
 * What each of the posts led to, by post id. An outcome can be too small or empty when
 * another of the posts has very many answers: see MAX_INSPIRED_POSTS_PER_QUERY.
 */
export const fetchStepOutcomes = async (
  ctx: FirestoreContext,
  posts: ProgressPost[],
  hiddenUserIds: Set<string>,
): Promise<Map<string, StepOutcome>> => {
  const { inspiredPosts, authorsById } = await fetchInspiredPosts(ctx, posts, hiddenUserIds);

  return new Map(
    posts.map(({ id }) => [
      id,
      toStepOutcome(
        inspiredPosts.filter(({ inspiredFromPostId }) => inspiredFromPostId === id),
        authorsById,
      ),
    ]),
  );
};

/**
 * The public steps of other people that were inspired by a step, newest first, from the
 * latest MAX_INSPIRED_POSTS_PER_QUERY. None when the step no longer exists or its author is
 * hidden by a block. Throws when it is someone else's private step.
 */
export const fetchStepsInspiredBy = async (
  ctx: FirestoreContext,
  stepId: string,
): Promise<StepDetails[]> => {
  const { post, hiddenUserIds } = await loadVisiblePost(ctx, stepId);

  if (!post) {
    return [];
  }

  const { inspiredPosts } = await fetchInspiredPosts(ctx, [post], hiddenUserIds);
  return buildStepDetails(ctx, inspiredPosts);
};
