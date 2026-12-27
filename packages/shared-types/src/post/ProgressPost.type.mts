import type { JourneyCategory } from '../journeys/JourneyCategory.type.mts';
import type { UploadedMediaFile } from '../shared/File.type.mts';
import type { StepInspiration, StepMoment } from '../steps/StepDetails.type.mts';
import type { Post } from './PostBasic.type.mts';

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
}

export interface UpdateProgressPostRequest {
  content?: string;
  mediaFiles?: UploadedMediaFile[];
  hashtags?: string[];
  isMilestone?: boolean;
}
