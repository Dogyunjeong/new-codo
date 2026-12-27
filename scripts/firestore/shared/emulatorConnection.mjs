import { deleteApp, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { getStorage } from 'firebase-admin/storage';

// A project id that starts with "demo-" exists only in the emulators. It is
// fixed here on purpose: these scripts must have no way to reach a live project.
const PROJECT_ID = 'demo-ziririt';
// Only the port can be changed, for a second set of emulators: the host stays local.
const AUTH_EMULATOR_ADDRESS = `127.0.0.1:${process.env.AUTH_EMULATOR_PORT ?? 9099}`;
const FIRESTORE_EMULATOR_ADDRESS = `127.0.0.1:${process.env.FIRESTORE_EMULATOR_PORT ?? 8085}`;
const STORAGE_EMULATOR_ADDRESS = `127.0.0.1:${process.env.STORAGE_EMULATOR_PORT ?? 9199}`;

export const STORAGE_EMULATOR_URL = `http://${STORAGE_EMULATOR_ADDRESS}`;
export const STORAGE_BUCKET = `${PROJECT_ID}.appspot.com`;

const START_EMULATORS_COMMAND = `firebase emulators:start --project ${PROJECT_ID} --only auth,firestore,storage`;

// Settings a developer may have for real projects. None of them may count here.
const LIVE_PROJECT_VARIABLES = [
  'GOOGLE_APPLICATION_CREDENTIALS',
  'GOOGLE_CLOUD_PROJECT',
  'GCLOUD_PROJECT',
  'FIREBASE_CONFIG',
];

const pointEnvironmentAtEmulators = () => {
  LIVE_PROJECT_VARIABLES.forEach((name) => {
    delete process.env[name];
  });

  process.env.FIREBASE_AUTH_EMULATOR_HOST = AUTH_EMULATOR_ADDRESS;
  process.env.FIRESTORE_EMULATOR_HOST = FIRESTORE_EMULATOR_ADDRESS;
  process.env.FIREBASE_STORAGE_EMULATOR_HOST = STORAGE_EMULATOR_ADDRESS;
  process.env.STORAGE_EMULATOR_HOST = STORAGE_EMULATOR_URL;
};

const isAnswering = async (address) => {
  try {
    await fetch(`http://${address}/`, { signal: AbortSignal.timeout(3000) });
    return true;
  } catch {
    return false;
  }
};

const assertEmulatorsAreRunning = async () => {
  const emulators = [
    { name: 'auth', address: AUTH_EMULATOR_ADDRESS },
    { name: 'firestore', address: FIRESTORE_EMULATOR_ADDRESS },
    { name: 'storage', address: STORAGE_EMULATOR_ADDRESS },
  ];
  const answers = await Promise.all(emulators.map(({ address }) => isAnswering(address)));
  const missing = emulators.filter((_, index) => !answers[index]);

  if (missing.length === 0) {
    return;
  }

  const missingList = missing.map(({ name, address }) => `${name} (${address})`).join(', ');
  throw new Error(
    `These Firebase emulators are not running: ${missingList}.\nStart them with: ${START_EMULATORS_COMMAND}`,
  );
};

/** Admin access to the local emulators, which security rules do not limit. */
export const connectToEmulators = async () => {
  pointEnvironmentAtEmulators();
  await assertEmulatorsAreRunning();

  const app = initializeApp({ projectId: PROJECT_ID, storageBucket: STORAGE_BUCKET });
  const firestore = getFirestore(app);
  firestore.settings({ ignoreUndefinedProperties: true });

  return {
    auth: getAuth(app),
    bucket: getStorage(app).bucket(),
    firestore,
    disconnect: () => deleteApp(app),
  };
};
