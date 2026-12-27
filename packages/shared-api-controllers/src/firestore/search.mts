import { collection, query, where, type QueryConstraint } from 'firebase/firestore';
import type { FirestoreContext } from './FirestoreContext.mts';
import { getHiddenUserIds } from './hiddenUsers.mts';
import { fetchVisiblePosts, publicPostsWithHashtag } from './postQueries.mts';
import { fetchPublicJourneys } from './publicJourneys.mts';
import { lastKeyWithPrefix, toSearchKey } from './searchText.mts';
import { buildStepDetails } from './stepDetails.mts';
import type { JourneySummary, StepDetails, StoredUser, UserSummary } from './types.mts';
import { toUserSummary } from './userMappers.mts';
import { fetchVisibleEntities } from './visibleEntities.mts';

const SEARCH_LIMIT = 20;

export interface SearchMatches {
  users: UserSummary[];
  journeys: JourneySummary[];
  steps: StepDetails[];
}

const startingWith = (field: string, searchKey: string): QueryConstraint[] => [
  where(field, '>=', searchKey),
  where(field, '<=', lastKeyWithPrefix(searchKey)),
];

const searchUsers = async (
  ctx: FirestoreContext,
  hiddenUserIds: Set<string>,
  searchKey: string,
): Promise<UserSummary[]> => {
  const matchingUsers = await Promise.all(
    ['displayNameLower', 'username'].map((field) =>
      fetchVisibleEntities<StoredUser>(
        query(collection(ctx.db, 'users'), ...startingWith(field, searchKey)),
        (user) => !hiddenUserIds.has(user.id),
        SEARCH_LIMIT,
      ),
    ),
  );
  const uniqueUsers = new Map(matchingUsers.flat().map((user) => [user.id, user]));

  return [...uniqueUsers.values()].slice(0, SEARCH_LIMIT).map(toUserSummary);
};

/** Finds names and journey titles that start with the text, and steps by hashtag. */
export const searchByText = async (ctx: FirestoreContext, text: string): Promise<SearchMatches> => {
  const searchKey = toSearchKey(text).replace(/^[#@]+/, '');

  if (!searchKey) {
    return { users: [], journeys: [], steps: [] };
  }

  const hiddenUserIds = await getHiddenUserIds(ctx);
  const [users, journeys, posts] = await Promise.all([
    searchUsers(ctx, hiddenUserIds, searchKey),
    fetchPublicJourneys(
      ctx,
      hiddenUserIds,
      SEARCH_LIMIT,
      ...startingWith('titleLower', searchKey),
    ),
    fetchVisiblePosts(ctx, hiddenUserIds, SEARCH_LIMIT, ...publicPostsWithHashtag(searchKey)),
  ]);

  return { users, journeys, steps: await buildStepDetails(ctx, posts) };
};
