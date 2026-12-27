import { deleteApp, initializeApp } from 'firebase-admin/app';
import { FieldValue, getFirestore, type Firestore } from 'firebase-admin/firestore';
import { getStorage, type Storage } from 'firebase-admin/storage';
import { FIRESTORE_EMULATOR_PORT, STORAGE_EMULATOR_PORT } from './emulatorPorts.mts';

interface AdminAccess {
  db: Firestore;
  bucket: ReturnType<Storage['bucket']>;
}

/** Read and write past the security rules. Reaches the emulators only. */
export const withAdminAccess = async <T,>(run: (admin: AdminAccess) => Promise<T>): Promise<T> => {
  process.env.FIRESTORE_EMULATOR_HOST = `127.0.0.1:${FIRESTORE_EMULATOR_PORT}`;
  process.env.FIREBASE_STORAGE_EMULATOR_HOST = `127.0.0.1:${STORAGE_EMULATOR_PORT}`;
  const app = initializeApp(
    { projectId: 'demo-ziririt', storageBucket: 'demo-ziririt.appspot.com' },
    `admin-${Math.random().toString(36).slice(2)}`,
  );

  try {
    return await run({ db: getFirestore(app), bucket: getStorage(app).bucket() });
  } finally {
    await deleteApp(app);
  }
};

/**
 * Change a document past the rules, to get the old shapes the rules no longer let
 * anyone write. Fields set to null are removed.
 */
export const patchAsAdmin = (
  documentPath: string,
  changes: Record<string, string | number | null>,
): Promise<void> =>
  withAdminAccess(async ({ db }) => {
    const storedChanges = Object.fromEntries(
      Object.entries(changes).map(([name, value]) => [name, value ?? FieldValue.delete()]),
    );
    await db.doc(documentPath).set(storedChanges, { merge: true });
  });

/** Delete only this document, and leave everything that belongs to it. */
export const deleteAsAdmin = (documentPath: string): Promise<void> =>
  withAdminAccess(async ({ db }) => {
    await db.doc(documentPath).delete();
  });
