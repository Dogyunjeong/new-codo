import type { Firestore } from 'firebase/firestore';
import type { FirebaseStorage } from 'firebase/storage';

/**
 * Injected runtime dependencies for the Firestore-backed controllers.
 *
 * The app (mobile/web) provides the Firestore + Storage instances and a
 * `getCurrentUid` accessor backed by Firebase Auth, so this package never
 * imports the Firebase app/auth singletons directly.
 *
 * `db` must be created with `ignoreUndefinedProperties: true`: optional fields
 * are written as `undefined`, which then leaves them out of the document.
 */
export interface FirestoreContext {
  db: Firestore;
  storage: FirebaseStorage;
  getCurrentUid: () => string | null;
}

export const requireUid = (ctx: FirestoreContext): string => {
  const uid = ctx.getCurrentUid();

  if (!uid) {
    throw new Error('Not authenticated');
  }

  return uid;
};

/**
 * Base for the Firestore controllers. Holds the injected context and provides
 * the no-op transport setters that exist purely for drop-in compatibility with
 * the HTTP controller API (Firestore needs neither a base URL nor a token).
 */
export abstract class FirestoreBaseController {
  constructor(protected readonly ctx: FirestoreContext) {}

  public setBaseUrl = (_baseUrl: string): void => {};
  public setAccessToken = (_accessToken: string): void => {};
}
