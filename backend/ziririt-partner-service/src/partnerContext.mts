import type {
  PartnerErrorCode,
  PartnerPostAuthor,
  PostSource,
  UserBlock,
} from '@base/shared-types';
import type {
  DocumentData,
  DocumentReference,
  DocumentSnapshot,
  Firestore,
  Transaction,
} from 'firebase-admin/firestore';
// By path: the index of that package loads the Firestore SDK for apps.
import { isPossibleDocumentId } from '../../../packages/shared-api-controllers/src/firestore/documentIds.mts';

/** Check every id from outside with it: one with a '/' would name a document elsewhere. */
export { isPossibleDocumentId };

/** Who is calling, as their login token says. */
export interface Learner {
  /** Their id in Ziririt. Never the one they have in the partner app. */
  userId: string;
  source: PostSource;
}

export interface PartnerContext {
  db: Firestore;
  learner: Learner;
}

/** A refusal that the partner app is told about. Anything else becomes a 'server-error'. */
export class PartnerError extends Error {
  constructor(
    public readonly code: PartnerErrorCode,
    message: string,
  ) {
    super(message);
    this.name = 'PartnerError';
  }
}

/** The same for every reason, so that nobody can tell a hidden post from none at all. */
export const createNoPostError = (): PartnerError =>
  new PartnerError('not-found', 'There is no such post');

/** Throws 'not-found' for what cannot be an id. */
export const getPostRef = ({ db }: PartnerContext, postId: string): DocumentReference => {
  if (!isPossibleDocumentId(postId)) {
    throw createNoPostError();
  }

  return db.collection('posts').doc(postId);
};

/** Public and from the learner's own app. They must not find out that any other one exists. */
export const isVisiblePost = ({ source }: Learner, post: DocumentSnapshot): boolean =>
  post.get('isPrivate') === false && post.get('source') === source;

/** Throws 'not-found' for a private post, for one from Ziririt itself, and for none at all. */
export const assertVisiblePost = (learner: Learner, post: DocumentSnapshot): void => {
  if (!isVisiblePost(learner, post)) {
    throw createNoPostError();
  }
};

/** Document id in `blocks`. */
export const getBlockId = (blockerId: string, blockedId: string): string =>
  `${blockerId}_${blockedId}`;

/** Everyone the learner must not see: who they blocked, and who blocked them. */
export const getHiddenUserIds = async ({ db, learner }: PartnerContext): Promise<Set<string>> => {
  const blocks = db.collection('blocks');
  const [blocksByLearner, blocksOfLearner] = await Promise.all([
    blocks.where('blockerId', '==', learner.userId).get(),
    blocks.where('blockedId', '==', learner.userId).get(),
  ]);

  return new Set([
    ...blocksByLearner.docs.map((block) => (block.data() as UserBlock).blockedId),
    ...blocksOfLearner.docs.map((block) => (block.data() as UserBlock).blockerId),
  ]);
};

/** Exists while the data of a learner is being deleted. */
export const getDeletionRef = (db: Firestore, userId: string): DocumentReference =>
  db.collection('partnerDeletions').doc(userId);

/** Call it in every transaction that stores something for the learner. */
export const assertNotDeleting = async (
  { db, learner }: PartnerContext,
  transaction: Transaction,
): Promise<void> => {
  const deletion = await transaction.get(getDeletionRef(db, learner.userId));

  if (deletion.exists) {
    throw new PartnerError('deletion-in-progress', 'Your data is being deleted right now');
  }
};

/** Without user data, the person deleted their account. */
export const toPartnerAuthor = (
  userId: string,
  userData: DocumentData | undefined,
): PartnerPostAuthor => ({
  userId,
  displayName: userData?.displayName || userData?.username || '',
  ...(userData?.avatarUrl && { avatarUrl: userData.avatarUrl }),
});
