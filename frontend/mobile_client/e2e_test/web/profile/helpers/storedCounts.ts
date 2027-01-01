import { readDocument } from '../../support/storedDocuments';

export const readCount = async (path: string, countField: string): Promise<number> =>
  Number((await readDocument(path))?.[countField] ?? 0);
