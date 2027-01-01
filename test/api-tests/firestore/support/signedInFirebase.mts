import { deleteApp, initializeApp } from 'firebase/app';
import {
  connectAuthEmulator,
  createUserWithEmailAndPassword,
  getAuth,
  signInWithEmailAndPassword,
} from 'firebase/auth';
import { connectFirestoreEmulator, initializeFirestore, type Firestore } from 'firebase/firestore';
import { connectStorageEmulator, getStorage, type FirebaseStorage } from 'firebase/storage';
import { deleteTestUserData } from './deleteTestUserData.mts';
import {
  AUTH_EMULATOR_PORT,
  FIRESTORE_EMULATOR_PORT,
  STORAGE_EMULATOR_PORT,
} from './emulatorPorts.mts';

const PROJECT_ID = 'demo-ziririt';
const EMULATOR_HOST = '127.0.0.1';
const PASSWORD = 'password123';

export interface SignedInFirebase {
  uid: string;
  email: string;
  db: Firestore;
  storage: FirebaseStorage;
  getCurrentUid: () => string | null;
  /** Call when the test is over: closes the app and deletes what the user made. */
  dispose: () => Promise<void>;
}

const uniqueSuffix = (): string => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

/**
 * Sign up a brand-new user in the emulators, on a Firebase app of its own, so
 * several users can be signed in at once. No profile document is written.
 *
 * Tests never clear the emulators as a whole, which would remove the seed data:
 * fresh users keep them apart, and `dispose` removes each user's own data.
 */
export const signInNewUser = async (name: string): Promise<SignedInFirebase> => {
  const suffix = uniqueSuffix();
  const email = `${name}_${suffix}@example.com`.toLowerCase();
  const app = initializeApp(
    { apiKey: 'demo-api-key', projectId: PROJECT_ID, storageBucket: `${PROJECT_ID}.appspot.com` },
    `${name}-${suffix}`,
  );

  const firebaseAuth = getAuth(app);
  connectAuthEmulator(firebaseAuth, `http://${EMULATOR_HOST}:${AUTH_EMULATOR_PORT}`, { disableWarnings: true });
  const db = initializeFirestore(app, { ignoreUndefinedProperties: true });
  connectFirestoreEmulator(db, EMULATOR_HOST, FIRESTORE_EMULATOR_PORT);
  const storage = getStorage(app);
  connectStorageEmulator(storage, EMULATOR_HOST, STORAGE_EMULATOR_PORT);

  const { user } = await createUserWithEmailAndPassword(firebaseAuth, email, PASSWORD);

  return {
    uid: user.uid,
    email,
    db,
    storage,
    getCurrentUid: () => firebaseAuth.currentUser?.uid ?? null,
    dispose: async () => {
      await deleteApp(app);
      await deleteTestUserData(user.uid);
    },
  };
};

/** Let the app of one user use the account of another, as after a sign-in in another tab. */
export const switchAccount = async (
  firebase: SignedInFirebase,
  account: SignedInFirebase,
): Promise<void> => {
  await signInWithEmailAndPassword(getAuth(firebase.db.app), account.email, PASSWORD);
};
