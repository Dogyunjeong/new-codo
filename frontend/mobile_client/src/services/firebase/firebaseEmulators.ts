import { Platform } from 'react-native';
import { Auth, connectAuthEmulator } from 'firebase/auth';
import { connectFirestoreEmulator, Firestore } from 'firebase/firestore';
import { connectStorageEmulator, FirebaseStorage } from 'firebase/storage';
import { isUsingFirebaseEmulators } from '../../config/firebase.config';

// These match the ports in firebase.json.
const AUTH_EMULATOR_PORT = 9099;
const FIRESTORE_EMULATOR_PORT = 8085;
const STORAGE_EMULATOR_PORT = 9199;

/**
 * On the Android emulator `localhost` is the emulated phone itself; the
 * computer that runs the Firebase emulators is reached at 10.0.2.2.
 */
const getEmulatorHost = (): string => {
  if (Platform.OS === 'android') {
    return '10.0.2.2';
  }

  return '127.0.0.1';
};

export const connectAuthToEmulator = (auth: Auth): void => {
  if (!isUsingFirebaseEmulators()) {
    return;
  }

  connectAuthEmulator(auth, `http://${getEmulatorHost()}:${AUTH_EMULATOR_PORT}`, {
    disableWarnings: true,
  });
};

export const connectFirestoreToEmulator = (firestore: Firestore): void => {
  if (!isUsingFirebaseEmulators()) {
    return;
  }

  connectFirestoreEmulator(firestore, getEmulatorHost(), FIRESTORE_EMULATOR_PORT);
};

export const connectStorageToEmulator = (storage: FirebaseStorage): void => {
  if (!isUsingFirebaseEmulators()) {
    return;
  }

  connectStorageEmulator(storage, getEmulatorHost(), STORAGE_EMULATOR_PORT);
};
