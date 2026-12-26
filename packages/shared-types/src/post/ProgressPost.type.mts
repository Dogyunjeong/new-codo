import type { JourneyBase } from '../journeys/Journey.type.mts';
import type { Inspiration } from '../inspirations/Inspiration.type.mts';
import type { JourneyCategory } from '../journeys/JourneyCategory.type.mts';
import type { UploadedMediaFile } from '../shared/File.type.mts';
import type { StepInspiration, StepMoment } from '../steps/StepDetails.type.mts';
import type { Post, PostUser } from './PostBasic.type.mts';

export interface ProgressPost extends Post {
  journeyId: string;
  isMilestone: boolean;
  // Copied from the journey, so a post can be filtered and shown on its own
  isPrivate: boolean;
  journeyTitle: string;
  journeyCategory: JourneyCategory;
  moment: StepMoment;
  linkUrl?: string;
  inspiredFromPostId?: string;
  inspiredBy?: StepInspiration;
  likesCount: number;
  commentsCount: number;
  // Inspiration chain tracking
  rootInspirationId?: string;  // ID of the root inspiration if this is inspired
  inspirationChainDepth?: number;  // Depth in inspiration chain (0 for original)
}

export interface ProgressPostWithDetails extends ProgressPost {
  user: PostUser;
  goal: JourneyBase;
  // Inspiration chain details
  rootInspiration?: Inspiration;
  inspiredFromPost?: ProgressPost;
  inspirations?: Inspiration[];
}

export interface CreateProgressPostRequest {
  journeyId: string;
  content: string;
  mediaFiles?: UploadedMediaFile[];
  hashtags?: string[];
  isMilestone?: boolean;
  // For inspired posts
  inspiredFromPostId?: string;
  rootInspirationId?: string;
}

export interface UpdateProgressPostRequest {
  content?: string;
  mediaFiles?: UploadedMediaFile[];
  hashtags?: string[];
  isMilestone?: boolean;
}

export interface MediaFile {
  id: string;
  url: string;
  type: MediaType;
  size: number;
  filename: string;
  createdAt: Date;
}

export enum MediaType {
  IMAGE = 'image',
  VIDEO = 'video'
}

// Re-export for backward compatibility
export interface PostWithDetails extends ProgressPostWithDetails {}
