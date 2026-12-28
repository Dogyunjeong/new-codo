import { collection, getDocsFromServer, limit, orderBy, query } from 'firebase/firestore';
import { runFewAtOnce } from './chunks.mts';
import { getUsersById } from './documentLookups.mts';
import type { FirestoreContext } from './FirestoreContext.mts';
import type { AuthorDetails, ProgressPost, StoredUser } from './types.mts';
import { toAuthorDetails } from './userMappers.mts';

const MAX_LIKERS_SHOWN = 3;

/** Some more than are shown, because the reader, the author and hidden people are left out. */
const LIKES_TO_LOAD_PER_POST = MAX_LIKERS_SHOWN + 5;

/** The likes of a post have the id of the person who likes it. */
const fetchLatestLikerIds = async (ctx: FirestoreContext, postId: string): Promise<string[]> => {
  const likes = await getDocsFromServer(
    query(
      collection(ctx.db, 'posts', postId, 'likes'),
      orderBy('createdAt', 'desc'),
      limit(LIKES_TO_LOAD_PER_POST),
    ),
  );
  return likes.docs.map(({ id }) => id);
};

/**
 * Up to three people who like each of the posts, the latest first, by post id. Leaves out
 * the reader, the author, people hidden by a block and those who deleted their account.
 * Takes one request per liked post, a few at a time, so give it only posts whose likers
 * are shown.
 */
export const fetchLikersByPostId = async (
  ctx: FirestoreContext,
  posts: ProgressPost[],
  hiddenUserIds: Set<string>,
): Promise<Map<string, AuthorDetails[]>> => {
  const uid = ctx.getCurrentUid();
  const likedPosts = posts.filter(({ likesCount }) => likesCount > 0);
  const likerIdsByPostId = new Map<string, string[]>();

  await runFewAtOnce(likedPosts, async (post) => {
    const likerIds = await fetchLatestLikerIds(ctx, post.id);
    likerIdsByPostId.set(
      post.id,
      likerIds.filter(
        (likerId) => likerId !== uid && likerId !== post.userId && !hiddenUserIds.has(likerId),
      ),
    );
  });

  const usersById = await getUsersById(ctx, [...likerIdsByPostId.values()].flat());

  return new Map(
    [...likerIdsByPostId].map(([postId, likerIds]) => [
      postId,
      likerIds
        .map((likerId) => usersById.get(likerId))
        .filter((user): user is StoredUser => user !== undefined)
        .slice(0, MAX_LIKERS_SHOWN)
        .map((user) => toAuthorDetails(user.id, user)),
    ]),
  );
};
