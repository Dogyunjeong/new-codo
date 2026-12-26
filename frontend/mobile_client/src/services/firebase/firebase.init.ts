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

/**
 * Firebase app instance
 */
let firebaseApp: FirebaseApp;

/**
 * Firebase auth instance
 */
let firebaseAuth: Auth;

/**
 * Firestore instance (optional, for future use)
 */
let firestore: Firestore | null = null;

/**
 * Firebase storage instance (optional, for future use)
 */
let storage: FirebaseStorage | null = null;

/**
 * Initialize Firebase with v9+ modular SDK
 */
export const initializeFirebase = (): FirebaseApp => {
  try {
    const firebaseConfig = getFirebaseConfig();
    
    // Check if Firebase is already initialized
    if (getApps().length === 0) {
      console.log('Initializing Firebase app...');
      firebaseApp = initializeApp(firebaseConfig);
      
      firebaseAuth = initializeAuth(firebaseApp, { persistence: getAuthPersistence() });
      connectAuthToEmulator(firebaseAuth);
    } else {
      console.log('Firebase already initialized, using existing app');
      firebaseApp = getApp();
      firebaseAuth = getAuth(firebaseApp);
    }
    
    return firebaseApp;
  } catch (error) {
    console.error('Error initializing Firebase:', error);
    throw error;
  }
};

/**
 * Get Firebase app instance
 */
export const getFirebaseApp = (): FirebaseApp => {
  if (!firebaseApp) {
    return initializeFirebase();
  }
  return firebaseApp;
};

/**
 * Get Firebase auth instance
 */
export const getFirebaseAuth = (): Auth => {
  if (!firebaseAuth) {
    initializeFirebase();
  }
  return firebaseAuth;
};

/**
 * Get Firestore instance (lazy initialization)
 */
export const getFirestoreInstance = (): Firestore => {
  if (!firestore) {
    const app = getFirebaseApp();
    // `ignoreUndefinedProperties` lets us write entities that carry optional
    // fields as `undefined` (e.g. parentCommentId, description) without throwing.
    try {
      firestore = initializeFirestore(app, { ignoreUndefinedProperties: true });
    } catch {
      // Already initialized elsewhere — fall back to the existing instance.
      firestore = getFirestore(app);
    }

    connectFirestoreToEmulator(firestore);
  }
  return firestore;
};

/**
 * Get Storage instance (lazy initialization)
 */
export const getStorageInstance = (): FirebaseStorage => {
  if (!storage) {
    const app = getFirebaseApp();
    storage = getStorage(app);
    connectStorageToEmulator(storage);
  }
  return storage;
};

/**
 * Check if Firebase is initialized
 */
export const isFirebaseInitialized = (): boolean => {
  return getApps().length > 0;
};

/**
 * Sign out and clean up Firebase instances
 */
export const cleanupFirebase = async (): Promise<void> => {
  try {
    if (firebaseAuth) {
      await firebaseAuth.signOut();
    }
    // Note: We don't delete the app as it might be used elsewhere
    console.log('Firebase cleanup completed');
  } catch (error) {
    console.error('Error during Firebase cleanup:', error);
  }
};

// Initialize Firebase when this module is imported
// This ensures Firebase is ready when the app starts
if (!isFirebaseInitialized()) {
  initializeFirebase();
}
