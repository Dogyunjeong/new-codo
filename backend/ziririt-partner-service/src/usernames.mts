import type { Transaction } from 'firebase-admin/firestore';
// By path: the index of that package loads the Firestore SDK for apps.
import { findFreeUsername } from '../../../packages/shared-api-controllers/src/firestore/usernameGenerator.mts';
import type { PartnerContext } from './partnerContext.mts';

/**
 * Makes up a username that nobody has, and keeps it for the learner. It looks names up and
 * then writes, so the transaction can read nothing more after it.
 */
export const reserveNewUsername = async (
  { db, learner }: PartnerContext,
  transaction: Transaction,
  now: Date,
): Promise<string> => {
  // A document for every name in use is what makes usernames unique.
  const reservations = db.collection('usernames');
  const username = await findFreeUsername(async (candidate) => {
    const reservation = await transaction.get(reservations.doc(candidate));
    return reservation.exists;
  });

  transaction.create(reservations.doc(username), { userId: learner.userId, createdAt: now });
  return username;
};
