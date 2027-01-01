import type {
  DocumentReference,
  Firestore,
  ReadWriteTransactionOptions,
  Transaction,
} from 'firebase-admin/firestore';

type Update<T> = (transaction: Transaction) => Promise<T>;

interface TransactionHooks {
  before?: () => Promise<void>;
  /** Once it is saved. Throwing here is like losing the answer of the server. */
  after?: (isAnythingChanged: boolean) => Promise<void>;
}

const WRITE_METHODS = ['create', 'set', 'update', 'delete'];

/** The same object, except for some of its methods. */
const withMethods = <T extends object>(target: T, methods: Record<string, unknown>): T =>
  new Proxy(target, {
    get: (_target, name) => {
      const ownMethod = methods[String(name)];

      if (ownMethod) {
        return ownMethod;
      }

      const value = Reflect.get(target, name);
      return typeof value === 'function' ? value.bind(target) : value;
    },
  });

const watchWrites = (transaction: Transaction, onWrite: () => void): Transaction =>
  withMethods(
    transaction,
    Object.fromEntries(
      WRITE_METHODS.map((name) => [
        name,
        (...values: unknown[]) => {
          onWrite();
          return Reflect.get(transaction, name).apply(transaction, values);
        },
      ]),
    ),
  );

/** A database that lets a test act before and after every transaction. */
export const watchTransactions = (db: Firestore, { before, after }: TransactionHooks): Firestore =>
  withMethods(db, {
    runTransaction: async <T,>(
      update: Update<T>,
      options?: ReadWriteTransactionOptions,
    ): Promise<T> => {
      let isAnythingChanged = false;

      await before?.();
      const result = await db.runTransaction(
        (transaction) =>
          update(
            watchWrites(transaction, () => {
              isAnythingChanged = true;
            }),
          ),
        options,
      );
      await after?.(isAnythingChanged);

      return result;
    },
  });

/** A database that lets a test act before a transaction reads several documents at once. */
export const actBeforeReading = (db: Firestore, act: () => Promise<void>): Firestore =>
  withMethods(db, {
    runTransaction: <T,>(update: Update<T>, options?: ReadWriteTransactionOptions): Promise<T> =>
      db.runTransaction(
        (transaction) =>
          update(
            withMethods(transaction, {
              getAll: async (...refs: DocumentReference[]) => {
                await act();
                return transaction.getAll(...refs);
              },
            }),
          ),
        options,
      ),
  });

/** The next change is saved, but its answer gets lost, and nothing works after that. */
export const breakAfterNextChange = (db: Firestore): Firestore => {
  let isBroken = false;

  const failWhenBroken = async (): Promise<void> => {
    if (isBroken) {
      throw new Error('connection lost');
    }
  };

  return watchTransactions(db, {
    before: failWhenBroken,
    after: async (isAnythingChanged) => {
      isBroken ||= isAnythingChanged;
      await failWhenBroken();
    },
  });
};

/** The SDK runs a transaction again when the answer to it got lost. Here that happens to all. */
export const runEveryTransactionTwice = (db: Firestore): Firestore =>
  withMethods(db, {
    runTransaction: async <T,>(
      update: Update<T>,
      options?: ReadWriteTransactionOptions,
    ): Promise<T> => {
      await db.runTransaction(update, options);
      return db.runTransaction(update, options);
    },
  });

/** How often the library tries a transaction when nobody tells it. */
const DEFAULT_ATTEMPTS = 5;

/**
 * Others change the same documents so often that Firestore refuses each transaction this many
 * times first. Leaves out the pauses of the library in between, which would take minutes.
 */
export const refuseEveryTransaction = (db: Firestore, refusalsCount: number): Firestore =>
  withMethods(db, {
    runTransaction: async <T,>(
      update: Update<T>,
      options?: ReadWriteTransactionOptions,
    ): Promise<T> => {
      if (refusalsCount >= (options?.maxAttempts ?? DEFAULT_ATTEMPTS)) {
        throw Object.assign(new Error('Too much contention on these documents'), { code: 10 });
      }

      return db.runTransaction(update, options);
    },
  });
