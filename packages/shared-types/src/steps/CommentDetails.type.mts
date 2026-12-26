import type { AuthorDetails } from '../users/UserSummary.type.mts';

export interface CommentDetails {
  id: string;
  author: AuthorDetails;
  content: string;
  /** The parent may have been deleted since; show such a reply on its own. */
  parentCommentId?: string;
  createdAt: Date;
  isMine: boolean;
}
