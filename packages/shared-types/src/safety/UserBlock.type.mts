/** Stored as blocks/{blockerId}_{blockedId}. Hides both people from each other. */
export interface UserBlock {
  blockerId: string;
  blockedId: string;
  createdAt: Date;
}
