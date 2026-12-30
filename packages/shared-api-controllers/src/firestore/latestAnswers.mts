import { limit, orderBy, where } from 'firebase/firestore';
import { fetchDocumentsByIds, getUsersById } from './documentLookups.mts';
import { isPossibleDocumentId } from './documentIds.mts';
import { requireUid, type FirestoreContext } from './FirestoreContext.mts';
import { snapshotsToEntities } from './mappers.mts';
import { fetchPosts, onlyPublicPosts, postsQuery, withPostIds } from './postQueries.mts';
import { toStepExcerpt } from './stepExcerpts.mts';
import { getHappenedAt } from './stepTime.mts';
import type { ProgressPost, StepAnswer } from './types.mts';
import { toAuthorDetails } from './userMappers.mts';

/** Answers from before these are not looked for, also when a journey has only older ones. */
const MAX_ANSWERS_TO_LOAD = 100;

/** The newest public posts of anybody that quote the signed-in user. */
export const fetchPostsQuotingMe = async (ctx: FirestoreContext): Promise<ProgressPost[]> =>
  fetchPosts(
    ctx,
    onlyPublicPosts,
    where('inspiredBy.authorId', '==', requireUid(ctx)),
    orderBy('createdAt', 'desc'),
    limit(MAX_ANSWERS_TO_LOAD),
  );

/** Anyone can store that my step inspired theirs, so this finds only steps that are mine. */
const getOwnPostsById = async (
  ctx: FirestoreContext,
  postIds: string[],
): Promise<Map<string, ProgressPost>> => {
  const docs = await fetchDocumentsByIds([...new Set(postIds)], (postIdChunk) =>
    postsQuery(ctx, where('userId', '==', requireUid(ctx)), withPostIds(postIdChunk)),
  );
  return new Map(snapshotsToEntities<ProgressPost>({ docs }).map((post) => [post.id, post]));
};

/**
 * The newest step of someone else that was inspired by a step of mine, by the id of my
 * journey. Leaves out people hidden by a block, and those who deleted their account.
 */
export const pickLatestAnswers = async (
  ctx: FirestoreContext,
  postsQuotingMe: ProgressPost[],
  hiddenUserIds: Set<string>,
): Promise<Map<string, StepAnswer>> => {
  const uid = requireUid(ctx);
  const answeringPosts = postsQuotingMe.filter(
    ({ userId, inspiredFromPostId }) =>
      userId !== uid && !hiddenUserIds.has(userId) && isPossibleDocumentId(inspiredFromPostId),
  );
  const [ownPostsById, usersById] = await Promise.all([
    getOwnPostsById(
      ctx,
      answeringPosts.map(({ inspiredFromPostId }) => inspiredFromPostId as string),
    ),
    getUsersById(
      ctx,
      answeringPosts.map(({ userId }) => userId),
    ),
  ]);
  const answers = answeringPosts.flatMap((post): [string, StepAnswer][] => {
    const ownPost = ownPostsById.get(post.inspiredFromPostId as string);
    const author = usersById.get(post.userId);

    if (!ownPost || !author) {
      return [];
    }

    const answer = toStepExcerpt(post, toAuthorDetails(author.id, author));
    const ownStep = { stepId: ownPost.id, happenedAt: getHappenedAt(ownPost) };
    return [[ownPost.journeyId, { ownStep, answer }]];
  });

  // The last entry of a journey stays in the map, so the newest has to come last.
  return new Map(answers.reverse());
};
