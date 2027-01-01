import type { DocumentData, Query } from 'firebase-admin/firestore';
import { splitIntoChunks } from '../../../../packages/shared-api-controllers/src/firestore/chunks.mts';
import { getTestDb } from './emulator.mts';

export type DocumentsByPath = Record<string, DocumentData>;

const NESTED_COLLECTIONS = ['comments', 'likes', 'savedSteps', 'private'];

/** Undefined when there is no such document. */
export const readDocument = async (path: string): Promise<DocumentData | undefined> =>
  (await getTestDb().doc(path).get()).data();

export const readPaths = async (query: Query): Promise<string[]> =>
  (await query.get()).docs.map(({ ref }) => ref.path).sort();

/**
 * All documents that hold one of the texts, in their path or in a field other than
 * `inspiredFromPostId`, which keeps the id of a deleted post. Goes through the whole database,
 * so it also finds what no query of the service finds.
 */
export const readDocumentsWith = async (texts: string[]): Promise<DocumentsByPath> => {
  const db = getTestDb();
  const rootCollections = await db.listCollections();
  const snapshots = await Promise.all([
    ...rootCollections.map((collection) => collection.get()),
    ...NESTED_COLLECTIONS.map((name) => db.collectionGroup(name).get()),
  ]);
  const documents = snapshots
    .flatMap(({ docs }) => docs)
    .filter((document) => {
      const fields = { ...document.data(), inspiredFromPostId: undefined };
      const storedText = `${document.ref.path} ${JSON.stringify(fields)}`;
      return texts.some((text) => storedText.includes(text));
    });

  return Object.fromEntries(documents.map((document) => [document.ref.path, document.data()]));
};

/** Many documents at once, which saves one request for each. */
export const storeDocuments = async (documents: DocumentsByPath): Promise<void> => {
  const db = getTestDb();

  await Promise.all(
    splitIntoChunks(Object.entries(documents), 500).map((chunk) => {
      const batch = db.batch();
      chunk.forEach(([path, data]) => batch.set(db.doc(path), data));
      return batch.commit();
    }),
  );
};
