import {
  collection,
  deleteField,
  doc,
  getDocsFromServer,
  query,
  where,
  type DocumentReference,
  type Query,
} from 'firebase/firestore';
import { runFewAtOnce } from './chunks.mts';
import type { FirestoreContext } from './FirestoreContext.mts';
import { removeFollow } from './followRemoval.mts';
import { snapshotToEntity } from './mappers.mts';
import { deleteMediaFolder } from './mediaFolder.mts';
import { deleteDocuments, runSignedInTransaction, updateDocuments } from './onlineWrites.mts';
import { deletePostsOfUser, hidePosts } from './postDeletion.mts';
import { fetchPosts, onlyPublicPosts } from './postQueries.mts';
import { removeReactionsOfUser } from './reactionsOfDeletedAccount.mts';
import type { StoredUser } from './types.mts';
import { getHeldReservationRef } from './usernameReservations.mts';

/**
 * Asks the server for one kind of data of a user, deletes all of it, and tells
 * whether there was any. Safe to repeat, also after it stopped halfway.
 */
type AccountDeletionStep = (ctx: FirestoreContext, uid: string) => Promise<boolean>;

const findRefs = async (documents: Query): Promise<DocumentReference[]> =>
  (await getDocsFromServer(documents)).docs.map(({ ref }) => ref);

const deleteFoundDocuments = async (ctx: FirestoreContext, documents: Query): Promise<boolean> => {
  const refs = await findRefs(documents);
  await deleteDocuments(ctx, refs);

  return refs.length > 0;
};

// ----- Own content -----

const deleteJourneysAndPosts: AccountDeletionStep = async (ctx, uid) => {
  const isOwn = where('userId', '==', uid);
  const [journeyRefs, posts] = await Promise.all([
    findRefs(query(collection(ctx.db, 'journeys'), isOwn)),
    fetchPosts(ctx, isOwn),
  ]);

  // Hidden first: a new like or comment could otherwise arrive after those of its post
  // were deleted, and nobody can find it any more once the post is gone.
  await hidePosts(ctx, posts);
  await deleteDocuments(ctx, journeyRefs);
  await deletePostsOfUser(ctx, uid, posts);

  return journeyRefs.length > 0 || posts.length > 0;
};

const deleteSavedSteps: AccountDeletionStep = (ctx, uid) =>
  deleteFoundDocuments(ctx, collection(ctx.db, 'users', uid, 'savedSteps'));

const deleteOwnBlocks: AccountDeletionStep = (ctx, uid) =>
  deleteFoundDocuments(ctx, query(collection(ctx.db, 'blocks'), where('blockerId', '==', uid)));

// ----- Traces in posts of other people -----

const removeLikes: AccountDeletionStep = (ctx, uid) => removeReactionsOfUser(ctx, uid, 'likes');

const removeComments: AccountDeletionStep = (ctx, uid) =>
  removeReactionsOfUser(ctx, uid, 'comments');

/**
 * Other people's steps can quote this user: a copy of the username, avatar and
 * words. Quotes in private steps cannot be found, let alone removed. They stay stored,
 * but stepQuotes.mts leaves them out for every reader once the profile is gone.
 */
const removeQuotes: AccountDeletionStep = async (ctx, uid) => {
  const quotingPostRefs = await findRefs(
    query(collection(ctx.db, 'posts'), onlyPublicPosts, where('inspiredBy.authorId', '==', uid)),
  );
  await updateDocuments(
    ctx,
    quotingPostRefs.map((ref) => ({ ref, changes: { inspiredBy: deleteField() } })),
  );

  return quotingPostRefs.length > 0;
};

// ----- Profile and follows -----

/** The rules allow it only together. Old profiles can have no username, or one never reserved. */
const deleteProfileAndUsername: AccountDeletionStep = async (ctx, uid) => {
  const userRef = doc(ctx.db, 'users', uid);

  return runSignedInTransaction(ctx, async (transaction) => {
    const user = snapshotToEntity<StoredUser>(await transaction.get(userRef));

    if (!user) {
      return false;
    }

    const reservationRef = await getHeldReservationRef(ctx, transaction, uid, user.username);
    transaction.delete(userRef);

    if (reservationRef) {
      transaction.delete(reservationRef);
    }

    return true;
  });
};

const removeFollows: AccountDeletionStep = async (ctx, uid) => {
  const follows = collection(ctx.db, 'follows');
  const [followsByUser, followsOfUser] = await Promise.all([
    getDocsFromServer(query(follows, where('followerId', '==', uid))),
    getDocsFromServer(query(follows, where('followingId', '==', uid))),
  ]);
  const foundFollows = [...followsByUser.docs, ...followsOfUser.docs];

  await runFewAtOnce(foundFollows, (follow) =>
    removeFollow(ctx, follow.data().followerId, follow.data().followingId),
  );

  return foundFollows.length > 0;
};

/**
 * Everything a user stored, except the private account with the mark.
 *
 * The order:
 *  - What other people can see goes first, and the photo files last: they are many,
 *    and nothing links to them by then.
 *  - The username becomes free only when the old content is gone.
 *  - Follows wait for the profile to be gone. Until then people could go on following
 *    it, and the rules would let its counts move only one follow at a time.
 *
 * Kept on purpose:
 *  - Blocks that other people made against this user. A rule that lets the blocked
 *    person delete them would let anybody get around a block.
 *  - Reports by and about this user. The people who run the app still need them.
 */
export const ACCOUNT_DELETION_STEPS: AccountDeletionStep[] = [
  deleteJourneysAndPosts,
  removeLikes,
  removeComments,
  removeQuotes,
  deleteSavedSteps,
  deleteOwnBlocks,
  deleteProfileAndUsername,
  removeFollows,
  deleteMediaFolder,
];
