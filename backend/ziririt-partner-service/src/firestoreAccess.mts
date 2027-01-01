import { applicationDefault, initializeApp } from 'firebase-admin/app';
import { getFirestore, type Firestore } from 'firebase-admin/firestore';

/**
 * For transactions on what many people can change at the same moment, such as a post that they
 * react to. The library gives up after five attempts by itself. It pauses longer after each, so
 * these take about a minute in all.
 */
export const PATIENTLY = { maxAttempts: 10 };

/**
 * Full access to the Firestore of Ziririt, past its security rules. Talks to the emulator
 * instead when FIRESTORE_EMULATOR_HOST is set.
 */
export const connectToFirestore = (projectId: string): Firestore => {
  const db = getFirestore(initializeApp({ projectId, credential: applicationDefault() }));
  // As in the app: optional fields are written as `undefined`, which leaves them out.
  db.settings({ ignoreUndefinedProperties: true });

  return db;
};
