import { firestoreEmulator } from './emulatorRequests';
import { decodeFields, encodeFields } from './firestoreValues';

export interface StoredStep {
  id: string;
  journeyId: string;
  content: string;
  hashtags: string[];
  moment: 'up' | 'down' | null;
  isMilestone: boolean;
  linkUrl?: string;
  inspiredFromPostId?: string;
  inspiredBy?: { stepId: string; authorUsername: string; excerpt: string };
  mediaFiles: { originalUrl: string; uploadedGCSKey: string }[];
}

export const saveDocument = async (path: string, data: Record<string, unknown>): Promise<void> => {
  await firestoreEmulator.request(`/${path}`, 'PATCH', { fields: encodeFields(data) });
};

export const deleteDocument = async (path: string): Promise<void> => {
  await firestoreEmulator.request(`/${path}`, 'DELETE');
};

export const readDocument = async (path: string): Promise<Record<string, unknown>> => {
  const response = await firestoreEmulator.request(`/${path}`, 'GET');
  return decodeFields((await response.json()).fields);
};

export const readDocumentsOfUser = async <StoredDocument,>(
  collectionId: 'posts' | 'journeys',
  userId: string,
): Promise<StoredDocument[]> => {
  const response = await firestoreEmulator.request(':runQuery', 'POST', {
    structuredQuery: {
      from: [{ collectionId }],
      where: {
        fieldFilter: {
          field: { fieldPath: 'userId' },
          op: 'EQUAL',
          value: { stringValue: userId },
        },
      },
    },
  });
  const results = (await response.json()) as { document?: { fields: never } }[];

  return results.flatMap(({ document }) =>
    document ? [decodeFields(document.fields) as StoredDocument] : [],
  );
};

export const readStepsOfUser = (userId: string): Promise<StoredStep[]> =>
  readDocumentsOfUser<StoredStep>('posts', userId);
