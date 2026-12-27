import { doc, getDocFromServer } from 'firebase/firestore'
import { getFirestoreInstance } from '../../../services/firebase/firebase.init'

/**
 * Throws when Firestore can't reach its server. Offline, the shared controllers
 * answer a list query with whatever steps are cached, often none, instead of an
 * error. Run this next to such a query, so that a timeline with missing steps
 * counts as a failed load.
 */
export const requireServerConnection = async (journeyId: string): Promise<void> => {
  await getDocFromServer(doc(getFirestoreInstance(), 'journeys', journeyId))
}
