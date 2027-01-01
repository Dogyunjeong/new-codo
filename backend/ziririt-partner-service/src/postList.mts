import type { PartnerPostPage } from '@base/shared-types';
import {
  FieldPath,
  type DocumentSnapshot,
  type Query,
  type QueryDocumentSnapshot,
} from 'firebase-admin/firestore';
import type { ListRequest } from './listRequest.mts';
import { getHiddenUserIds, type PartnerContext } from './partnerContext.mts';
import { toPartnerPosts } from './partnerPosts.mts';
import { toCursor, type PostPosition } from './postCursor.mts';

/**
 * firestore.indexes.json has an index for the whole list and one for each filter, which
 * Firestore joins for several. The id settles the order of equal times.
 */
const queryPublicPosts = (
  { db, learner }: PartnerContext,
  { learningLanguage, kind, authorId }: ListRequest,
): Query =>
  Object.entries({
    source: learner.source,
    isPrivate: false,
    learningLanguage,
    partnerKind: kind,
    userId: authorId,
  })
    .filter(([, value]) => value !== undefined)
    .reduce<Query>(
      (query, [field, value]) => query.where(field, '==', value),
      db.collection('posts'),
    )
    .orderBy('createdAt', 'desc')
    .orderBy(FieldPath.documentId(), 'desc');

/** Only loaded when hidden people leave gaps, so it may be large: they can have many posts. */
const FURTHER_POSTS_COUNT = 200;

/** Loads on past the posts of hidden people until there are enough, or none are left. */
const loadVisiblePosts = async (
  query: Query,
  hiddenUserIds: Set<string>,
  wantedCount: number,
  foundPosts: QueryDocumentSnapshot[] = [],
  loadedCount = wantedCount,
): Promise<DocumentSnapshot[]> => {
  const { docs } = await query.limit(loadedCount).get();
  const posts = [...foundPosts, ...docs.filter((post) => !hiddenUserIds.has(post.get('userId')))];

  if (docs.length < loadedCount || posts.length >= wantedCount) {
    return posts.slice(0, wantedCount);
  }

  return loadVisiblePosts(
    query.startAfter(docs[docs.length - 1]),
    hiddenUserIds,
    wantedCount,
    posts,
    Math.max(wantedCount, FURTHER_POSTS_COUNT),
  );
};

const startAfter = (query: Query, position: PostPosition | null): Query =>
  position ? query.startAfter(position.createdAt, position.postId) : query;

/** The public posts from the learner's app, newest first, without those of hidden people. */
export const listPosts = async (
  ctx: PartnerContext,
  request: ListRequest,
): Promise<PartnerPostPage> => {
  const { limit, after, authorId } = request;
  const hiddenUserIds = await getHiddenUserIds(ctx);

  // Otherwise it would load every post of that person, only to leave them all out.
  if (authorId !== undefined && hiddenUserIds.has(authorId)) {
    return { posts: [], nextCursor: null };
  }

  // One more than the page holds tells whether there is a next one.
  const posts = await loadVisiblePosts(
    startAfter(queryPublicPosts(ctx, request), after),
    hiddenUserIds,
    limit + 1,
  );
  const pagePosts = posts.slice(0, limit);

  return {
    posts: await toPartnerPosts(
      ctx,
      pagePosts.map((post) => post.data()!),
    ),
    nextCursor: posts.length > limit ? toCursor(pagePosts[limit - 1]) : null,
  };
};
