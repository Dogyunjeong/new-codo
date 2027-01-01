import type { BlockedPersonList, UserBlock } from '@base/shared-types';
import type {
  DocumentReference,
  DocumentSnapshot,
  Timestamp,
  Transaction,
} from 'firebase-admin/firestore';
// By path: the index of that package loads the Firestore SDK for apps.
import { moveCount } from '../../../packages/shared-api-controllers/src/firestore/counts.mts';
import { toFollowId } from '../../../packages/shared-api-controllers/src/firestore/relationIds.mts';
import {
  assertNotDeleting,
  getBlockId,
  isPossibleDocumentId,
  PartnerError,
  toPartnerAuthor,
  type PartnerContext,
} from './partnerContext.mts';

/** Where a block between the two is stored: by the learner, or by the other one. */
export const getBlockRefs = (
  { db, learner }: PartnerContext,
  userId: string,
): DocumentReference[] => [
  db.collection('blocks').doc(getBlockId(learner.userId, userId)),
  db.collection('blocks').doc(getBlockId(userId, learner.userId)),
];

/** Last blocked first. Leaves out people who deleted their account. */
export const listBlocks = async ({ db, learner }: PartnerContext): Promise<BlockedPersonList> => {
  const { docs } = await db.collection('blocks').where('blockerId', '==', learner.userId).get();

  // getAll() refuses an empty list.
  if (docs.length === 0) {
    return { people: [] };
  }

  const userRefs = docs
    .map((block) => block.data() as Omit<UserBlock, 'createdAt'> & { createdAt: Timestamp })
    .sort((blockA, blockB) => blockB.createdAt.toMillis() - blockA.createdAt.toMillis())
    .map((block) => db.collection('users').doc(block.blockedId));
  const users = await db.getAll(...userRefs);

  return {
    people: users
      .filter((user) => user.exists)
      .map((user) => toPartnerAuthor(user.id, user.data())),
  };
};

/** People can block without a profile, which is where the counts are. */
const lowerCount = (
  transaction: Transaction,
  user: DocumentSnapshot,
  countField: 'followingCount' | 'followersCount',
): void => {
  if (!user.exists) {
    return;
  }

  transaction.update(user.ref, { [countField]: moveCount(user.get(countField), -1) });
};

const endFollow = (
  transaction: Transaction,
  follow: DocumentSnapshot,
  { follower, followed }: { follower: DocumentSnapshot; followed: DocumentSnapshot },
): void => {
  if (!follow.exists) {
    return;
  }

  transaction.delete(follow.ref);
  lowerCount(transaction, follower, 'followingCount');
  lowerCount(transaction, followed, 'followersCount');
};

/** Also ends the follows between the two, both ways. Safe to repeat. */
export const blockPerson = async (ctx: PartnerContext, userId: string): Promise<void> => {
  const { db, learner } = ctx;

  if (userId === learner.userId) {
    throw new PartnerError('invalid-request', 'You cannot block yourself');
  }

  if (!isPossibleDocumentId(userId)) {
    throw new PartnerError('not-found', 'There is no such person');
  }

  const blockRef = db.collection('blocks').doc(getBlockId(learner.userId, userId));

  await db.runTransaction(async (transaction) => {
    await assertNotDeleting(ctx, transaction);

    const [block, ownFollow, otherFollow, learnerProfile, person] = await transaction.getAll(
      blockRef,
      db.collection('follows').doc(toFollowId(learner.userId, userId)),
      db.collection('follows').doc(toFollowId(userId, learner.userId)),
      db.collection('users').doc(learner.userId),
      db.collection('users').doc(userId),
    );

    if (block.exists) {
      return;
    }

    if (!person.exists) {
      throw new PartnerError('not-found', 'There is no such person');
    }

    const newBlock: UserBlock = {
      blockerId: learner.userId,
      blockedId: userId,
      createdAt: new Date(),
    };
    transaction.create(blockRef, newBlock);
    endFollow(transaction, ownFollow, { follower: learnerProfile, followed: person });
    endFollow(transaction, otherFollow, { follower: person, followed: learnerProfile });
  });
};

/** Follows that the block ended do not come back. Safe to repeat. */
export const unblockPerson = async (
  { db, learner }: PartnerContext,
  userId: string,
): Promise<void> => {
  if (!isPossibleDocumentId(userId)) {
    return;
  }

  await db.collection('blocks').doc(getBlockId(learner.userId, userId)).delete();
};
