import { Timestamp } from 'firebase/firestore';

/** Minimal structural shape shared by Firestore document/query snapshots. */
interface ReadableSnapshot {
  exists(): boolean;
  id: string;
  data(): unknown;
}

/**
 * Convert an arbitrary stored value into a `Date`.
 * Firestore returns `Timestamp` for date fields; reads/writes elsewhere may
 * already hold `Date`, ISO strings, or epoch numbers.
 */
export const toDate = (value: unknown): Date => {
  if (value instanceof Timestamp) {
    return value.toDate();
  }

  if (value instanceof Date) {
    return value;
  }

  if (typeof value === 'string' || typeof value === 'number') {
    return new Date(value);
  }

  return new Date(0);
};

/**
 * Recursively convert Firestore `Timestamp` fields to `Date` on a plain object.
 */
export const normalizeTimestamps = <T extends Record<string, unknown>,>(data: T): T => {
  const entries = Object.keys(data).map((key) => {
    const value = data[key];

    if (value instanceof Timestamp) {
      return [key, value.toDate()] as const;
    }

    return [key, value] as const;
  });

  return Object.fromEntries(entries) as T;
};

/**
 * Map a document snapshot to a typed entity, injecting the doc id as `id`.
 * Returns `null` for missing documents.
 */
export const snapshotToEntity = <T,>(snapshot: ReadableSnapshot): T | null => {
  if (!snapshot.exists()) {
    return null;
  }

  const raw = (snapshot.data() ?? {}) as Record<string, unknown>;
  const data = normalizeTimestamps(raw);
  return { id: snapshot.id, ...data } as T;
};

/**
 * Map a query snapshot's docs to typed entities, dropping any that fail to map.
 */
export const snapshotsToEntities = <T,>(snapshot: { docs: ReadableSnapshot[] }): T[] =>
  snapshot.docs.map((d) => snapshotToEntity<T>(d)).filter((e): e is T => e !== null);
