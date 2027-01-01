import type { FirestoreContext } from '@base/shared-api-controllers/firestore';
import { doc, getDoc, type DocumentData } from 'firebase/firestore';

type ReaderOfOwnProfile = Pick<FirestoreContext, 'db'> & { uid: string };

/** The public profile document of a user as it is stored, which holds more than the app shows. */
export const readStoredUser = async ({
  db,
  uid,
}: ReaderOfOwnProfile): Promise<DocumentData | undefined> =>
  (await getDoc(doc(db, 'users', uid))).data();

export const readUsername = async (user: ReaderOfOwnProfile): Promise<string> =>
  (await readStoredUser(user))?.username ?? '';
