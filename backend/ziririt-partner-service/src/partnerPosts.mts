import type { PartnerPost } from '@base/shared-types';
import { Timestamp, type DocumentData } from 'firebase-admin/firestore';
// By path: the index of that package loads the Firestore SDK for apps.
import { getPhotoUrls } from '../../../packages/shared-api-controllers/src/firestore/postPhotos.mts';
import type { ProgressPost } from '../../../packages/shared-api-controllers/src/firestore/types.mts';
import { toPartnerAuthor, type PartnerContext } from './partnerContext.mts';

/** A post that was saved a moment ago still has the date it was made with. */
const toIsoTime = (time: Timestamp | Date): string =>
  (time instanceof Timestamp ? time.toDate() : time).toISOString();

/** Stored posts as the partner app shows them, in the same order. */
export const toPartnerPosts = async (
  { db, learner }: PartnerContext,
  posts: DocumentData[],
): Promise<PartnerPost[]> => {
  // Firestore refuses to look up nothing.
  if (posts.length === 0) {
    return [];
  }

  const authorIds = [...new Set<string>(posts.map(({ userId }) => userId))];
  const [authors, reactions] = await Promise.all([
    db.getAll(...authorIds.map((userId) => db.collection('users').doc(userId))),
    db.getAll(
      ...posts.map(({ id }) =>
        db.collection('posts').doc(id).collection('likes').doc(learner.userId),
      ),
    ),
  ]);
  const authorsById = new Map(authors.map((author) => [author.id, author.data()]));

  return posts.map((post, index) => ({
    type: 'ziririt' as const,
    id: post.id,
    author: toPartnerAuthor(post.userId, authorsById.get(post.userId)),
    content: post.content,
    photoUrls: getPhotoUrls(post as ProgressPost),
    learningLanguage: post.learningLanguage,
    journeyTitle: post.journeyTitle,
    kind: post.partnerKind,
    tags: post.partnerTags ?? [],
    data: post.partnerData,
    isMilestone: post.isMilestone,
    createdAt: toIsoTime(post.createdAt),
    reactionsCount: post.likesCount,
    isReactedByMe: reactions[index].exists,
    isMine: post.userId === learner.userId,
  }));
};
