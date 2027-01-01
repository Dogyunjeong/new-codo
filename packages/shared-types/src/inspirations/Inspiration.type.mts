export interface Inspiration {
  id: string;
  userId: string;
  originalPostId: string;
  parentInspirationId?: string;
  inspirationText?: string;
  chainDepth: number;
  createdAt: Date;
}
