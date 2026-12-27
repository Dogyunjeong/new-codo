import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import { getAuth, Auth, initializeAuth } from 'firebase/auth';
import { getFirestore, initializeFirestore, Firestore } from 'firebase/firestore';
import { getStorage, FirebaseStorage } from 'firebase/storage';
import { getFirebaseConfig } from '../../config/firebase.config';
import { getAuthPersistence } from './authPersistence';
import {
  connectAuthToEmulator,
  connectFirestoreToEmulator,
  connectStorageToEmulator,
} from './firebaseEmulators';

let firebaseApp: FirebaseApp;
let firebaseAuth: Auth;
let firestore: Firestore | null = null;
let storage: FirebaseStorage | null = null;

const isFirebaseInitialized = (): boolean => getApps().length > 0;

const initializeFirebase = (): FirebaseApp => {
  try {
    if (isFirebaseInitialized()) {
      console.log('Firebase already initialized, using existing app');
      firebaseApp = getApp();
      firebaseAuth = getAuth(firebaseApp);

      return firebaseApp;
    }

    console.log('Initializing Firebase app...');
    firebaseApp = initializeApp(getFirebaseConfig());
    firebaseAuth = initializeAuth(firebaseApp, { persistence: getAuthPersistence() });
    connectAuthToEmulator(firebaseAuth);

    return firebaseApp;
  } catch (error) {
    console.error('Error initializing Firebase:', error);
    throw error;
  }
};

export const getFirebaseApp = (): FirebaseApp => {
  if (!firebaseApp) {
    return initializeFirebase();
  }

  return firebaseApp;
};

export const getFirebaseAuth = (): Auth => {
  if (!firebaseAuth) {
    initializeFirebase();
  }

  return firebaseAuth;
};

const createFirestore = (app: FirebaseApp): Firestore => {
  try {
    // Lets us write entities that carry optional fields as `undefined`
    // (e.g. parentCommentId, description) without throwing.
    return initializeFirestore(app, { ignoreUndefinedProperties: true });
  } catch {
    // Already initialized elsewhere, so use that instance.
    return getFirestore(app);
  }
};

/** Starts Firestore on the first call. */
export const getFirestoreInstance = (): Firestore => {
  if (!firestore) {
    firestore = createFirestore(getFirebaseApp());
    connectFirestoreToEmulator(firestore);
  }

  return firestore;
};

/** Starts Storage on the first call. */
export const getStorageInstance = (): FirebaseStorage => {
  if (!storage) {
    storage = getStorage(getFirebaseApp());
    connectStorageToEmulator(storage);
  }

  return storage;
};

// Initialize Firebase when this module is imported
// This ensures Firebase is ready when the app starts
if (!isFirebaseInitialized()) {
  initializeFirebase();
}
