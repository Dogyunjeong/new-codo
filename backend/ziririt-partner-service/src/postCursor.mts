import { Timestamp, type DocumentSnapshot } from 'firebase-admin/firestore';
import { isPossibleDocumentId } from './partnerContext.mts';

/** Where a post stands in the list. Stays right when that post is deleted. */
export interface PostPosition {
  createdAt: Timestamp;
  postId: string;
}

/** Names the last post of a page, with its exact time: two can share the same millisecond. */
export const toCursor = (post: DocumentSnapshot): string => {
  const { seconds, nanoseconds } = post.get('createdAt') as Timestamp;
  return `${seconds}_${nanoseconds}_${post.id}`;
};

/** Null for anything that `toCursor` does not make. */
export const parseCursor = (cursor: unknown): PostPosition | null => {
  const [, seconds, nanoseconds, postId] =
    /^(\d{1,11})_(\d{1,9})_(.+)$/.exec(typeof cursor === 'string' ? cursor : '') ?? [];

  if (!isPossibleDocumentId(postId)) {
    return null;
  }

  return { createdAt: new Timestamp(Number(seconds), Number(nanoseconds)), postId };
};
