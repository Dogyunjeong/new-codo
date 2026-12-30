import { FIRESTORE_EMULATOR_URL, PROJECT_ID } from './emulatorAddresses';
import { requestAsAdmin } from './emulatorRequests';
import {
  decodeFields,
  type DocumentData,
  encodeFields,
  type FirestoreFields,
  type StoredValue,
} from './firestoreValues';

const DATABASE_NAME = `projects/${PROJECT_ID}/databases/(default)/documents`;
const DOCUMENTS_URL = `${FIRESTORE_EMULATOR_URL}/v1/${DATABASE_NAME}`;

export interface DocumentToWrite {
  path: string;
  data: DocumentData;
}

export interface StoredDocument {
  path: string;
  data: DocumentData;
  /** Changes with every write to the document */
  updateTime: string;
}

interface DocumentAnswer {
  name: string;
  fields?: FirestoreFields;
  updateTime: string;
}

const toStoredDocument = ({ name, fields, updateTime }: DocumentAnswer): StoredDocument => ({
  path: name.slice(DATABASE_NAME.length + 1),
  data: decodeFields(fields),
  updateTime,
});

const commitWrites = async (writes: object[]): Promise<void> => {
  await requestAsAdmin(`${DOCUMENTS_URL}:commit`, 'POST', { writes });
};

/** Writes all documents or none. Each replaces what its path held before. */
export const writeDocuments = (documents: DocumentToWrite[]): Promise<void> =>
  commitWrites(
    documents.map(({ path, data }) => ({
      update: { name: `${DATABASE_NAME}/${path}`, fields: encodeFields(data) },
    })),
  );

/** Changes only the given fields. A field that is undefined is taken out of the document. */
export const updateDocument = (
  path: string,
  changes: Record<string, StoredValue | undefined>,
): Promise<void> => {
  const keptFields = Object.entries(changes).filter(
    (change): change is [string, StoredValue] => change[1] !== undefined,
  );

  return commitWrites([
    {
      update: {
        name: `${DATABASE_NAME}/${path}`,
        fields: encodeFields(Object.fromEntries(keptFields)),
      },
      updateMask: { fieldPaths: Object.keys(changes) },
    },
  ]);
};

/** Adds one to a count in each document, also while the app changes other fields there. */
export const incrementCounts = (paths: string[], countField: string): Promise<void> =>
  commitWrites(
    paths.map((path) => ({
      transform: {
        document: `${DATABASE_NAME}/${path}`,
        fieldTransforms: [{ fieldPath: countField, increment: { integerValue: '1' } }],
      },
    })),
  );

/** Deleting what is not there also succeeds. */
export const deleteDocuments = (paths: string[]): Promise<void> =>
  commitWrites(paths.map((path) => ({ delete: `${DATABASE_NAME}/${path}` })));

/** Null when the document does not exist. */
export const readStoredDocument = async (path: string): Promise<StoredDocument | null> => {
  const response = await requestAsAdmin(`${DOCUMENTS_URL}/${path}`, 'GET');

  if (!response.ok) {
    return null;
  }

  return toStoredDocument((await response.json()) as DocumentAnswer);
};

/** Null when the document does not exist. */
export const readDocument = async (path: string): Promise<DocumentData | null> =>
  (await readStoredDocument(path))?.data ?? null;

export const doesDocumentExist = async (path: string): Promise<boolean> =>
  (await readStoredDocument(path)) !== null;

/** The documents of a top-level collection that have this text in the field. */
export const findDocuments = async (
  collectionId: string,
  field: string,
  text: string,
): Promise<StoredDocument[]> => {
  const response = await requestAsAdmin(`${DOCUMENTS_URL}:runQuery`, 'POST', {
    structuredQuery: {
      from: [{ collectionId }],
      where: {
        fieldFilter: {
          field: { fieldPath: field },
          op: 'EQUAL',
          value: { stringValue: text },
        },
      },
    },
  });
  const results = (await response.json()) as { document?: DocumentAnswer }[];

  return results.flatMap(({ document }) => (document ? [toStoredDocument(document)] : []));
};

export const findDocumentsOfUser = (
  collectionId: 'journeys' | 'posts',
  userId: string,
): Promise<StoredDocument[]> => findDocuments(collectionId, 'userId', userId);

export const listDocumentPaths = async (collectionPath: string): Promise<string[]> => {
  const response = await requestAsAdmin(`${DOCUMENTS_URL}/${collectionPath}?pageSize=300`, 'GET');
  const { documents = [] } = (await response.json()) as { documents?: DocumentAnswer[] };

  return documents.map((document) => toStoredDocument(document).path);
};
