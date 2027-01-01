import type { DocumentSnapshot } from 'firebase-admin/firestore';
import type { Learner } from './partnerContext.mts';

/**
 * Somebody else's document stands where only one of this learner can be. Everybody can work
 * out these ids, and firestore.rules keep apps from using them, so look at the rules first.
 */
export class ForeignDocumentError extends Error {
  /** The log leaves out messages, but shows this. */
  public readonly code: string;

  constructor(collectionId: string) {
    super(`A document in ${collectionId} belongs to somebody else`);
    this.name = 'ForeignDocumentError';
    this.code = collectionId;
  }
}

// Call these on whatever is found under an id of ids.mts, before anything is done with it.

export const assertOwnPost = (post: DocumentSnapshot, { userId, source }: Learner): void => {
  if (post.exists && (post.get('userId') !== userId || post.get('source') !== source)) {
    throw new ForeignDocumentError('posts');
  }
};

export const assertOwnJourney = (journey: DocumentSnapshot, { userId }: Learner): void => {
  if (journey.exists && journey.get('userId') !== userId) {
    throw new ForeignDocumentError('journeys');
  }
};
