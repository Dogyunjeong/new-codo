import {
  FieldPath,
  type DocumentReference,
  type DocumentSnapshot,
  type Firestore,
} from 'firebase-admin/firestore';
import { runUntilEnded, type RunTransaction } from './deletionGuard.mts';
import { endDeletion } from './deletionMark.mts';
import { deleteHiddenPosts, removeQuotes } from './deletionOfPosts.mts';
import { deleteAll, deleteCounted, updateAll } from './deletionPages.mts';
import { isPartnerUserId } from './ids.mts';

/** People of Ziririt delete their account in the app, which knows about their photos and login. */
export const assertFromPartnerApp = (userId: string): void => {
  if (!isPartnerUserId(userId)) {
    throw new Error('Only somebody from a partner app can be deleted here');
  }
};

const getParentPostRef = ({ ref }: DocumentSnapshot): DocumentReference => {
  const postRef = ref.parent.parent;

  if (!postRef) {
    throw new Error(`${ref.path} does not belong to a post`);
  }

  return postRef;
};

/**
 * Deletes everything that is stored for a learner, who can store nothing more by now. The
 * order keeps others from adding something that stays behind: nobody can like, comment on or
 * quote a hidden post, and nobody can follow a profile that is gone.
 *
 * Kept on purpose, as in the app: blocks that others made against the learner, and reports.
 */
const deleteEverythingOf = async (
  run: RunTransaction,
  db: Firestore,
  userId: string,
): Promise<void> => {
  const posts = db.collection('posts');
  const users = db.collection('users');
  const follows = db.collection('follows');

  await updateAll(run, posts, { userId, isPrivate: false }, { isPrivate: true });
  await removeQuotes(run, posts, { 'inspiredBy.authorId': userId });
  await deleteHiddenPosts(run, posts.where('userId', '==', userId));
  await deleteAll(run, db.collection('journeys'), { userId });

  await deleteCounted(
    run,
    db.collectionGroup('likes'),
    { userId },
    { getRef: getParentPostRef, countField: 'likesCount' },
  );
  await deleteCounted(
    run,
    db.collectionGroup('comments'),
    { userId },
    { getRef: getParentPostRef, countField: 'commentsCount' },
  );

  await deleteAll(run, db.collection('blocks'), { blockerId: userId });
  await deleteAll(run, users.doc(userId).collection('savedSteps'));
  await deleteAll(run, users.doc(userId).collection('private'));

  await deleteAll(run, users.where(FieldPath.documentId(), '==', userId));
  // Only now, so that nobody can take a username that a profile still shows.
  await deleteAll(run, db.collection('usernames'), { userId });

  await deleteCounted(
    run,
    follows,
    { followerId: userId },
    { getRef: (follow) => users.doc(follow.get('followingId')), countField: 'followersCount' },
  );
  await deleteCounted(
    run,
    follows,
    { followingId: userId },
    { getRef: (follow) => users.doc(follow.get('followerId')), countField: 'followingCount' },
  );
};

/** All that comes after the start of a deletion, whoever started it. */
export const finishDeletion = (run: RunTransaction, db: Firestore, userId: string): Promise<void> =>
  runUntilEnded(async () => {
    await deleteEverythingOf(run, db, userId);
    await endDeletion(run, db, userId);
  });
