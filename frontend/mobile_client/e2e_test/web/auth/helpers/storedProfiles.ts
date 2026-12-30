import { findDocuments, type StoredDocument } from '../../support/storedDocuments';

/** Every public profile with this display name; a second one would be a bug. */
export const findProfilesByDisplayName = (displayName: string): Promise<StoredDocument[]> =>
  findDocuments('users', 'displayName', displayName);
