import { deleteField, where, type DocumentReference } from 'firebase/firestore';
import { fetchDocumentsByIds, isPermissionDenied } from './documentLookups.mts';
import { requireUid, type FirestoreContext } from './FirestoreContext.mts';
import { updateDocuments } from './onlineWrites.mts';
import { onlyPublicPosts, postsQuery } from './postQueries.mts';
import { startOverWhen } from './startOverWhen.mts';
import type { ProgressPost } from './types.mts';

/** Take the quote out of posts. Both their author and the person who is quoted may do it. */
export const removeQuotesFrom = async (
  ctx: FirestoreContext,
  quotingPostRefs: DocumentReference[],
): Promise<void> =>
  updateDocuments(
    ctx,
    quotingPostRefs.map((ref) => ({ ref, changes: { inspiredBy: deleteField() } })),
  );

/**
 * Take the words of own posts out of every public post that quotes them. Call it once the
 * posts are private, because nobody can quote them any more from then on. Safe to repeat.
 *
 * It cannot find quotes in private posts of others, nor old ones that do not name their
 * author by id. Those stay stored, and stepDetails.mts leaves them out for everyone who cannot
 * read the quoted post, which is everyone once that is deleted.
 */
export const removeQuotesOf = async (ctx: FirestoreContext, ownPostIds: string[]): Promise<void> =>
  // When one of the quoting posts became private or was deleted since the query, the rules
  // refuse the change to all of them. The next query does not find that one any more.
  startOverWhen(isPermissionDenied, async () => {
    const quotingPosts = await fetchDocumentsByIds(ownPostIds, (postIdChunk) =>
      postsQuery(
        ctx,
        onlyPublicPosts,
        where('inspiredBy.authorId', '==', requireUid(ctx)),
        where('inspiredBy.stepId', 'in', postIdChunk),
      ),
    );

    await removeQuotesFrom(
      ctx,
      quotingPosts.map(({ ref }) => ref),
    );
  });

/**
 * Call it before own posts are deleted. The words of private ones should be gone already, but
 * removing them can have failed, and nobody tries it again once the post does not exist.
 */
export const removeQuotesOfPrivatePosts = async (
  ctx: FirestoreContext,
  ownPosts: ProgressPost[],
): Promise<void> => {
  const privatePosts = ownPosts.filter((post) => post.isPrivate !== false);

  await removeQuotesOf(
    ctx,
    privatePosts.map(({ id }) => id),
  );
};
