import { doc, getDocFromServer } from 'firebase/firestore'
import { getFirestoreInstance } from '../../services/firebase/firebase.init'

/**
 * Throws when Firestore can't reach its server. Offline, the shared controllers
 * answer a list query with whatever is cached, often nothing, instead of an
 * error. Run this next to such a query, so that an incomplete list counts as a
 * failed load. The document must be one that the signed-in user may read.
 */
export const requireServerConnection = async (
  collectionName: 'journeys' | 'users',
  documentId: string,
): Promise<void> => {
  await getDocFromServer(doc(getFirestoreInstance(), collectionName, documentId))
}
