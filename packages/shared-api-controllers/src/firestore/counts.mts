import type { DocumentSnapshot } from 'firebase/firestore';

/** A stored count moved up or down. Old counts can be too low, so it stops at 0. */
export const moveCount = (count: number | undefined, change: number): number =>
  Math.max(0, (count ?? 0) + change);

/** The stored count lowered by some amount. */
export const lowerCount = (snapshot: DocumentSnapshot, countField: string, amount = 1): number =>
  moveCount(snapshot.data()?.[countField] as number | undefined, -amount);
