import type { Transaction } from 'firebase/firestore';

type FirestoreSdk = typeof import('firebase/firestore');
type StorageSdk = typeof import('firebase/storage');

export type RequestName =
  | 'getDocFromServer'
  | 'getDocsFromServer'
  | 'runTransaction'
  | 'listAll'
  | 'deleteObject';

interface RequestHooks {
  /** Decides when to send a request. `send` also runs the hooks below. */
  around: <Result>(send: () => Promise<Result>) => Promise<Result>;
  before: (name: RequestName) => Promise<void>;
  /** After everything the app does before it saves or deletes something. */
  beforeChange: () => Promise<void>;
  /** `isChange` says whether the request saved or deleted something. */
  after: (name: RequestName, isChange: boolean) => Promise<void>;
  /** The SDK runs a transaction again when the answer to its first commit got lost. */
  isEveryTransactionRepeated: boolean;
}

const NO_HOOKS: RequestHooks = {
  around: (send) => send(),
  before: async () => undefined,
  beforeChange: async () => undefined,
  after: async () => undefined,
  isEveryTransactionRepeated: false,
};

/**
 * What a test does around the requests of the real SDK: let them fail, or let
 * somebody else act in between. Needs `vi.mock` with the functions below.
 */
export const requestHooks: RequestHooks = { ...NO_HOOKS };

export const removeRequestHooks = (): void => {
  Object.assign(requestHooks, NO_HOOKS);
};

const watch =
  <Args extends unknown[], Result>(
    name: RequestName,
    isChange: boolean,
    send: (...args: Args) => Promise<Result>,
  ) =>
  (...args: Args): Promise<Result> =>
    requestHooks.around(async () => {
      await requestHooks.before(name);

      if (isChange) {
        await requestHooks.beforeChange();
      }

      const result = await send(...args);
      await requestHooks.after(name, isChange);

      return result;
    });

const watchTransactions =
  (runTransaction: FirestoreSdk['runTransaction']): FirestoreSdk['runTransaction'] =>
  (db, updateFunction, options) => {
    let isChange = false;

    const run = () =>
      runTransaction(
        db,
        async (transaction) => {
          const watchedTransaction: Transaction = new Proxy(transaction, {
            get: (target, method: keyof Transaction) => {
              isChange = isChange || method !== 'get';
              return target[method].bind(target);
            },
          });
          const result = await updateFunction(watchedTransaction);

          if (isChange) {
            await requestHooks.beforeChange();
          }

          return result;
        },
        options,
      );

    return requestHooks.around(async () => {
      await requestHooks.before('runTransaction');
      const firstResult = await run();
      const result = requestHooks.isEveryTransactionRepeated ? await run() : firstResult;
      await requestHooks.after('runTransaction', isChange);

      return result;
    });
  };

export const watchFirestore = (firestore: FirestoreSdk): FirestoreSdk =>
  ({
    ...firestore,
    getDocFromServer: watch('getDocFromServer', false, firestore.getDocFromServer),
    getDocsFromServer: watch('getDocsFromServer', false, firestore.getDocsFromServer),
    runTransaction: watchTransactions(firestore.runTransaction),
  }) as FirestoreSdk;

export const watchStorage = (storage: StorageSdk): StorageSdk => ({
  ...storage,
  listAll: watch('listAll', false, storage.listAll),
  deleteObject: watch('deleteObject', true, storage.deleteObject),
});
