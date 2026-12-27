import type { Query } from 'firebase-admin/firestore';
import { withAdminAccess } from './adminAccess.mts';

/**
 * Delete everything a test user made, past the security rules. The emulator
 * goes through all documents on every write, so leftovers from earlier runs
 * would slow it down until tests time out.
 */
export const deleteTestUserData = (uid: string): Promise<void> =>
  withAdminAccess(async ({ db }) => {
    const writer = db.bulkWriter();

    const deleteAll = async (query: Query): Promise<void> => {
      const snapshot = await query.get();
      await Promise.all(snapshot.docs.map((document) => db.recursiveDelete(document.ref, writer)));
    };

    await Promise.all([
      deleteAll(db.collection('posts').where('userId', '==', uid)),
      deleteAll(db.collection('journeys').where('userId', '==', uid)),
      deleteAll(db.collection('follows').where('followerId', '==', uid)),
      deleteAll(db.collection('blocks').where('blockerId', '==', uid)),
      deleteAll(db.collection('reports').where('reporterId', '==', uid)),
      deleteAll(db.collection('usernames').where('userId', '==', uid)),
      db.recursiveDelete(db.collection('users').doc(uid), writer),
    ]);
    await writer.close();
  });
