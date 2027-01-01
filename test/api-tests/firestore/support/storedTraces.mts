import { isDeepStrictEqual } from 'node:util';
import type { DocumentData } from 'firebase-admin/firestore';
import { withAdminAccess } from './adminAccess.mts';

export type DocumentsByPath = Record<string, DocumentData>;

const NESTED_COLLECTIONS = ['comments', 'likes', 'savedSteps', 'private'];

/**
 * All documents that hold one of the texts, in their path or in any field. Goes
 * through the whole database, so it also finds what no query of the app finds.
 */
export const readDocumentsWith = (texts: string[]): Promise<DocumentsByPath> =>
  withAdminAccess(async ({ db }) => {
    const rootCollections = await db.listCollections();
    const snapshots = await Promise.all([
      ...rootCollections.map((collection) => collection.get()),
      ...NESTED_COLLECTIONS.map((name) => db.collectionGroup(name).get()),
    ]);
    const documents = snapshots
      .flatMap((snapshot) => snapshot.docs)
      .filter((document) => {
        const storedText = `${document.ref.path} ${JSON.stringify(document.data())}`;
        return texts.some((text) => storedText.includes(text));
      });

    return Object.fromEntries(documents.map((document) => [document.ref.path, document.data()]));
  });

export const findPathsWith = async (texts: string[]): Promise<string[]> =>
  Object.keys(await readDocumentsWith(texts)).sort();

const getChangedFields = (before: DocumentData, after: DocumentData): DocumentData =>
  Object.fromEntries(
    Object.keys({ ...before, ...after })
      .filter((field) => !isDeepStrictEqual(before[field], after[field]))
      .map((field) => [field, after[field]]),
  );

/** New values by path, for documents that are still there. A removed field is undefined. */
export const getChanges = (before: DocumentsByPath, after: DocumentsByPath): DocumentsByPath =>
  Object.fromEntries(
    Object.entries(after)
      .map(([path, data]) => [path, getChangedFields(before[path] ?? {}, data)] as const)
      .filter(([, changedFields]) => Object.keys(changedFields).length > 0),
  );

export const storePhotosOf = (uid: string, fileNames: string[]): Promise<void> =>
  withAdminAccess(async ({ bucket }) => {
    await Promise.all(
      fileNames.map((fileName) =>
        bucket
          .file(`media/${uid}/${fileName}`)
          .save('photo', { contentType: 'image/png', resumable: false }),
      ),
    );
  });

export const deleteFilesOf = (uid: string): Promise<void> =>
  withAdminAccess(async ({ bucket }) => {
    await bucket.deleteFiles({ prefix: `media/${uid}/` });
  });

export const findFilesOf = (uid: string): Promise<string[]> =>
  withAdminAccess(async ({ bucket }) => {
    const [files] = await bucket.getFiles({ prefix: `media/${uid}` });
    return files.map((file) => file.name).sort();
  });
