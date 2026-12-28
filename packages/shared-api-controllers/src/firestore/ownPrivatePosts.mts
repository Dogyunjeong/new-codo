import { where } from 'firebase/firestore';
import { requireUid, type FirestoreContext } from './FirestoreContext.mts';
import { fetchPosts } from './postQueries.mts';
import type { ProgressPost } from './types.mts';

/**
 * The steps that the signed-in user keeps to themselves, in all their journeys. The
 * stored counts are public and leave these out, so the owner's counts are made from them.
 */
export const fetchOwnPrivatePosts = async (ctx: FirestoreContext): Promise<ProgressPost[]> =>
  fetchPosts(ctx, where('userId', '==', requireUid(ctx)), where('isStepPrivate', '==', true));
