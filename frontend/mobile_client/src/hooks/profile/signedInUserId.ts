import { getFirebaseAuth } from '../../services/firebase/firebase.init'

/**
 * Who is signed in at this moment. A save can outlive its screen and even the
 * session, so it asks here instead of keeping what `useAuth` said when it began.
 */
export const getSignedInUserId = (): string | null => getFirebaseAuth().currentUser?.uid ?? null
