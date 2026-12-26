import type { DocumentSnapshot } from 'firebase/firestore';

/** The stored count lowered by some amount. Old counts can be too low, so it stops at 0. */
export const lowerCount = (
  snapshot: DocumentSnapshot,
  countField: string,
  amount = 1,
): number => Math.max(0, ((snapshot.data()?.[countField] as number | undefined) ?? 0) - amount);
