import { where, type QueryConstraint } from 'firebase/firestore';
import type { FirestoreContext } from './FirestoreContext.mts';
import { getHiddenUserIds } from './hiddenUsers.mts';
import { fetchPublicPostPage } from './publicPostPages.mts';
import { buildStepDetails } from './stepDetails.mts';
import { toPostPage } from './stepPages.mts';
import type { CommunityId, PartnerAppStepFilter, PostSource, StepPage } from './types.mts';

const fetchStepPage = async (
  ctx: FirestoreContext,
  cursor: string | undefined,
  ...filters: QueryConstraint[]
): Promise<StepPage> => {
  const hiddenUserIds = await getHiddenUserIds(ctx);
  const { posts, nextCursor } = toPostPage(
    await fetchPublicPostPage(ctx, hiddenUserIds, cursor, ...filters),
  );
  return { steps: await buildStepDetails(ctx, posts), nextCursor };
};

/** Newest public steps of the journeys in a community, those from partner apps included. */
export const fetchCommunitySteps = async (
  ctx: FirestoreContext,
  communityId: CommunityId,
  cursor?: string,
): Promise<StepPage> => fetchStepPage(ctx, cursor, where('journeyCommunity', '==', communityId));

/** Newest public steps that were shared from a partner app. */
export const fetchPartnerAppSteps = async (
  ctx: FirestoreContext,
  source: PostSource,
  { learningLanguage }: PartnerAppStepFilter,
  cursor?: string,
): Promise<StepPage> =>
  fetchStepPage(
    ctx,
    cursor,
    where('source', '==', source),
    ...(learningLanguage ? [where('learningLanguage', '==', learningLanguage)] : []),
  );
