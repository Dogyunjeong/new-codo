import { doc, type DocumentSnapshot, type Transaction } from 'firebase/firestore';
import { lowerCount } from './counts.mts';
import type { FirestoreContext } from './FirestoreContext.mts';
import { runSignedInTransaction } from './onlineWrites.mts';
import { toFollowId } from './relationIds.mts';

/** The user may have deleted their account. */
const lowerCountOfUser = (
  transaction: Transaction,
  user: DocumentSnapshot,
  countField: 'followingCount' | 'followersCount',
): void => {
  if (!user.exists()) {
    return;
  }

  transaction.update(user.ref, { [countField]: lowerCount(user, countField) });
};

/** End one follow, which either of the two may do, and lower the counts of both. Safe to repeat. */
export const removeFollow = async (
  ctx: FirestoreContext,
  followerId: string,
  followingId: string,
): Promise<void> => {
  const followRef = doc(ctx.db, 'follows', toFollowId(followerId, followingId));

  await runSignedInTransaction(ctx, async (transaction) => {
    const [follow, follower, followedUser] = await Promise.all([
      transaction.get(followRef),
      transaction.get(doc(ctx.db, 'users', followerId)),
      transaction.get(doc(ctx.db, 'users', followingId)),
    ]);

    if (!follow.exists()) {
      return;
    }

    transaction.delete(followRef);
    lowerCountOfUser(transaction, follower, 'followingCount');
    lowerCountOfUser(transaction, followedUser, 'followersCount');
  });
};
