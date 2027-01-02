import type { PostSource } from '../partners/PostSource.type.mts';
import type { CommunityId } from './Community.type.mts';

export interface PartnerApp {
  /** Everything shared from the app is in this community. */
  communityId: CommunityId;
  /** To filter its steps by. Exactly as the app sends them in `learningLanguage`. */
  learningLanguages: readonly string[];
}

export const PARTNER_APPS: Record<PostSource, PartnerApp> = {
  woojoolearn: {
    communityId: 'language-learning',
    learningLanguages: ['ko', 'en', 'de', 'ru', 'fr', 'id', 'ms', 'hi', 'vi'],
  },
};

/** Narrows the list of steps from a partner app. */
export interface PartnerAppStepFilter {
  /** One of the app's `learningLanguages`. Leave it out for all. */
  learningLanguage?: string;
}
