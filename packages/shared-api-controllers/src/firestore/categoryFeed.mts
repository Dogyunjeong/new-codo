import { where } from 'firebase/firestore';
import type { FirestoreContext } from './FirestoreContext.mts';
import { getHiddenUserIds } from './hiddenUsers.mts';
import { fetchPublicPostPage, toStepPage } from './publicStepPages.mts';
import { toStoryPage } from './stepStories.mts';
import type { JourneyCategory, ProgressPost, StepPage, StepStoryPage } from './types.mts';

/** Newest first: enough for one page and to know of a next one. */
const loadCategoryPosts = async (
  ctx: FirestoreContext,
  category: JourneyCategory,
  cursor?: string,
): Promise<ProgressPost[]> =>
  fetchPublicPostPage(
    ctx,
    await getHiddenUserIds(ctx),
    cursor,
    where('journeyCategory', '==', category),
  );

/** Newest public steps of the journeys in a category. */
export const fetchCategoryFeed = async (
  ctx: FirestoreContext,
  category: JourneyCategory,
  cursor?: string,
): Promise<StepPage> => toStepPage(ctx, await loadCategoryPosts(ctx, category, cursor));

/** The category feed with the newest step of each journey in a page. */
export const fetchCategoryStories = async (
  ctx: FirestoreContext,
  category: JourneyCategory,
  cursor?: string,
): Promise<StepStoryPage> => toStoryPage(ctx, await loadCategoryPosts(ctx, category, cursor));
