import type { UploadedMediaFile } from '../shared/File.type.mts';

// What all post-like content has
export interface Post {
  id: string;
  userId: string;
  content: string;
  createdAt: Date;
  updatedAt: Date;
  mediaFiles?: UploadedMediaFile[];
  hashtags?: string[];
}

// Comment interface for any post-like content
export interface Comment extends Post {
  postId: string;  // ID of the post this comment belongs to
  postType: PostType;  // Type of post being commented on
  parentCommentId?: string;  // For nested comments/replies
}

// Social stats for any post-like content
export interface SocialStats {
  likesCount: number;
  commentsCount: number;
  inspirationsCount?: number;  // Only for progress posts
}

// Enums
export enum PostType {
  PROGRESS_POST = 'progress_post',
  COMMENT = 'comment'
}
