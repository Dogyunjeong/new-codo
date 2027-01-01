import { createHash } from 'node:crypto';
import type { PostSource } from '@base/shared-types';
import type { Learner } from './partnerContext.mts';

// Ids are worked out and never looked up, so a repeated request, also one at the same time,
// always means the same document. These rules must never change: everything stored is found
// by them.

/**
 * Every id from here starts with one. No login of Ziririt has such an id, and firestore.rules
 * keep apps from making posts and journeys with one: people could work them out beforehand.
 */
const ID_PREFIXES: Record<PostSource, string> = { woojoolearn: 'wjl_' };

const HASH_LENGTH = 32;

/** Whether somebody comes from a partner app, and did not sign up in Ziririt. */
export const isPartnerUserId = (userId: string): boolean =>
  Object.values(ID_PREFIXES).some((prefix) => userId.startsWith(prefix));

const toId = (source: PostSource, ...parts: string[]): string => {
  const hash = createHash('sha256').update(parts.join(':')).digest('hex');
  return `${ID_PREFIXES[source]}${hash.slice(0, HASH_LENGTH)}`;
};

/** Everyone can read this id, so it does not give away the one in the partner app. */
export const toUserId = (source: PostSource, partnerUserId: string): string =>
  toId(source, source, partnerUserId);

export const toLanguageJourneyId = (
  { source, userId }: Learner,
  learningLanguage: string,
): string => toId(source, 'journey', userId, learningLanguage);

/** Never the one of a language, also when the app takes 'ko' as the key. */
export const toCustomJourneyId = ({ source, userId }: Learner, key: string): string =>
  toId(source, 'custom-journey', userId, key);

export const toPostId = ({ source, userId }: Learner, shareId: string): string =>
  toId(source, 'post', userId, shareId);
