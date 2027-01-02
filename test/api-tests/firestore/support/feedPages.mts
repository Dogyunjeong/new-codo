import type { StepStory, StepStoryPage } from '@base/shared-types';

interface FeedPage<Step> {
  steps: Step[];
  nextCursor: string | null;
}

export type LoadFeedPage<Step> = (cursor?: string) => Promise<FeedPage<Step>>;

/** The pages of a feed of Home, in the shape of the other feeds. */
export const toStoryPageLoader =
  (loadStories: (cursor?: string) => Promise<StepStoryPage>): LoadFeedPage<StepStory> =>
  async (cursor) => {
    const { stories, nextCursor } = await loadStories(cursor);
    return { steps: stories, nextCursor };
  };

/** Other tests add steps at the same time, so a new step may have left the first page. */
export const findStepInFeed = async <Step extends { id: string }>(
  loadPage: LoadFeedPage<Step>,
  stepId: string,
  pagesLeft = 5,
  cursor?: string,
): Promise<Step | undefined> => {
  const { steps, nextCursor } = await loadPage(cursor);
  const step = steps.find(({ id }) => id === stepId);

  if (step || !nextCursor || pagesLeft === 1) {
    return step;
  }

  return findStepInFeed(loadPage, stepId, pagesLeft - 1, nextCursor);
};

export const loadAllPages = async <Step,>(
  loadPage: LoadFeedPage<Step>,
  cursor?: string,
): Promise<FeedPage<Step>[]> => {
  const page = await loadPage(cursor);

  if (!page.nextCursor) {
    return [page];
  }

  return [page, ...(await loadAllPages(loadPage, page.nextCursor))];
};
