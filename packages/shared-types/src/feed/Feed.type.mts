import type { User } from '../auth/User.type.mts';
import type { Journey } from '../journeys/Journey.type.mts';
import type { Inspiration } from '../inspirations/Inspiration.type.mts';
import type { Post, SocialStats } from '../post/PostBasic.type.mts';

export interface FeedItem {
  id: string;
  type: FeedItemType;
  content: Post | Inspiration | Journey;
  user: User;
  timestamp: Date;
  socialStats: SocialStats;
  isLikedByUser?: boolean;
  isFollowedByUser?: boolean;
}

export enum FeedItemType {
  POST = 'post',
  INSPIRATION = 'inspiration',
  JOURNEY = 'journey',
  MILESTONE = 'milestone',
}
