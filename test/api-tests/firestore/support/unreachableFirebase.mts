import type { FirestoreContext } from '@base/shared-api-controllers/firestore';
import { deleteApp, initializeApp } from 'firebase/app';
import { connectFirestoreEmulator, initializeFirestore } from 'firebase/firestore';
import { connectStorageEmulator, getStorage } from 'firebase/storage';

// Nothing listens here, so every request fails as it does without a connection.
const UNUSED_PORT = 1;

export interface UnreachableFirebase extends FirestoreContext {
  dispose: () => Promise<void>;
}

/** What the controllers get when the phone has no connection. */
export const createUnreachableFirebase = (): UnreachableFirebase => {
  const app = initializeApp(
    { apiKey: 'demo-api-key', projectId: 'demo-ziririt', storageBucket: 'demo-ziririt.appspot.com' },
    'unreachable',
  );
  const db = initializeFirestore(app, { ignoreUndefinedProperties: true });
  connectFirestoreEmulator(db, '127.0.0.1', UNUSED_PORT);
  const storage = getStorage(app);
  connectStorageEmulator(storage, '127.0.0.1', UNUSED_PORT);

  return {
    db,
    storage,
    getCurrentUid: () => 'offline-user',
    dispose: () => deleteApp(app),
  };
};
