import { getApps, initializeApp, type App } from 'firebase-admin/app';
import { getAuth, type Auth } from 'firebase-admin/auth';
import { getFirestore, type Firestore } from 'firebase-admin/firestore';

// Ids that start with "demo-" exist only in the emulators, never in a live project.
const PROJECT_ID = 'demo-ziririt';
const APP_NAME = 'discover-e2e';

// The ports in firebase.json. The Admin SDK reads both variables, and another
// value lets a second set of emulators run next to the usual one.
process.env.FIREBASE_AUTH_EMULATOR_HOST ??= '127.0.0.1:9099';
process.env.FIRESTORE_EMULATOR_HOST ??= '127.0.0.1:8085';

const getApp = (): App =>
  getApps().find(({ name }) => name === APP_NAME) ??
  initializeApp({ projectId: PROJECT_ID }, APP_NAME);

export const getEmulatorAuth = (): Auth => getAuth(getApp());

export const getEmulatorFirestore = (): Firestore => getFirestore(getApp());

const isAnswering = async (address: string): Promise<boolean> => {
  try {
    await fetch(`http://${address}/`, { signal: AbortSignal.timeout(3000) });
    return true;
  } catch {
    return false;
  }
};

export const areEmulatorsRunning = async (): Promise<boolean> => {
  const answers = await Promise.all(
    [process.env.FIREBASE_AUTH_EMULATOR_HOST!, process.env.FIRESTORE_EMULATOR_HOST!].map(
      isAnswering,
    ),
  );

  return answers.every(Boolean);
};
